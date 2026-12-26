import type { Bindings } from '../../config/env'
import { logger } from '../../libs/logger'
import { dependency } from '../../libs/resilience'
import { span } from '../../libs/tracing'
import type { PhotoJob } from '../../types'
import type { ProductStore } from './products.store'

const webhook = dependency({ timeoutMs: 3000, retries: 2 })

/**
 * Queue delivery is at-least-once, so every step must be safe to repeat: the output
 * key is fixed per upload, `setPhoto` ignores older versions, and a missing
 * original means an earlier delivery finished.
 */
export async function processPhoto(env: Bindings, store: ProductStore, job: PhotoJob) {
  const original = await env.BUCKET.get(job.originalKey)
  if (!original) return
  const bytes = await original.arrayBuffer()
  const toWebp = async (width: number, quality: number) => {
    const out = await env.IMAGES.input(new Blob([bytes]).stream())
      .transform({ width, fit: 'scale-down' })
      .output({ format: 'image/webp', quality })
    return out.response().arrayBuffer()
  }

  const full = await toWebp(1280, 80)
  const info = await env.IMAGES.info(new Blob([full]).stream())
  if (!('width' in info)) throw new Error('converted image has no dimensions')
  const tiny = new Uint8Array(await toWebp(16, 40))

  const key = `photos/${job.originalKey.slice('originals/'.length)}.webp`
  await env.BUCKET.put(key, full, { httpMetadata: { contentType: 'image/webp' } })
  await store.setPhoto(job.productId, {
    key,
    width: info.width,
    height: info.height,
    placeholder: `data:image/webp;base64,${btoa(String.fromCharCode(...tiny))}`,
    version: job.uploadedAt,
  })
  await env.BUCKET.delete(job.originalKey)
}

export async function consumePhotoJobs(
  batch: MessageBatch<PhotoJob>,
  env: Bindings,
  store: ProductStore,
) {
  // One message fails alone: it is retried, then moves to the dead letter queue.
  for (const message of batch.messages) {
    try {
      await span('photo.process', () => processPhoto(env, store, message.body))
      message.ack()
    } catch (error) {
      logger.error('photo_job_failed', {
        messageId: message.id,
        attempts: message.attempts,
        error: String(error),
      })
      message.retry({ delaySeconds: 30 * message.attempts })
      continue
    }
    if (env.WEBHOOK_URL) {
      // Optional side effect: its failure must not redo or fail the finished job.
      const url = env.WEBHOOK_URL
      await webhook(async (signal) => {
        const res = await fetch(url, {
          method: 'POST',
          signal,
          headers: { 'content-type': 'application/json', 'idempotency-key': message.id },
          body: JSON.stringify({ type: 'product.photo_ready', productId: message.body.productId }),
        })
        if (!res.ok) throw new Error(`webhook answered ${res.status}`)
      }).catch((error) => logger.warn('webhook_failed', { error: String(error) }))
    }
  }
}
