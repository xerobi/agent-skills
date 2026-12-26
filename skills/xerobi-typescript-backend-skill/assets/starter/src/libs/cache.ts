import { CACHE_TTL_SECONDS } from '../constants'
import { logger } from './logger'

/**
 * Cache-aside on KV. KV is eventually consistent, so only cache data that may be
 * up to a TTL old. Never decide stock, money or permissions from it.
 * A KV failure falls through to the database.
 */
export async function cached<T>(
  kv: KVNamespace,
  key: string,
  waitUntil: (promise: Promise<unknown>) => void,
  load: () => Promise<T>,
): Promise<T> {
  try {
    const hit = await kv.get<T>(key, 'json')
    if (hit !== null) return hit
  } catch (error) {
    logger.warn('cache_read_failed', { error: String(error) })
  }
  const value = await load()
  waitUntil(
    kv
      .put(key, JSON.stringify(value), { expirationTtl: CACHE_TTL_SECONDS })
      .catch((error) => logger.warn('cache_write_failed', { error: String(error) })),
  )
  return value
}
