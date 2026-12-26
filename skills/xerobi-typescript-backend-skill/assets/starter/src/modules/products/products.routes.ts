import { createRoute, z } from '@hono/zod-openapi'
import { zValidator } from '@hono/zod-validator'
import type { Context } from 'hono'

import type { AppEnv } from '../../config/env'
import { ERROR_CODES, PHOTO_FORMATS } from '../../constants'
import { cached } from '../../libs/cache'
import { AppError, productNotFound } from '../../libs/errors'
import { ErrorResponse, json } from '../../libs/openapi'
import { createRouter, onInvalid } from '../../libs/router'
import { span } from '../../libs/tracing'
import { auth } from '../../middleware/auth'
import { rateLimit } from '../../middleware/rate-limit'
import { requirePermission } from '../../middleware/rbac'
import type { Product } from '../../types'
import { sha256Hex } from '../../utils'
import type { ProductStore } from './products.store'
import { ProductList, ProductParams, ProductQuery, Restock } from './products.validator'

const listProducts = createRoute({
  method: 'get',
  path: '/',
  request: { query: ProductQuery },
  responses: {
    200: json(ProductList, 'A page of products'),
    400: json(ErrorResponse, 'Invalid query'),
    429: json(ErrorResponse, 'Too many requests'),
  },
})

// Width and height let the client reserve space. The placeholder fills it until load.
const present = (p: Product) => ({
  id: p.id,
  name: p.name,
  stock: p.stock,
  image:
    p.imageKey && p.imageWidth && p.imageHeight && p.placeholder
      ? {
          url: `/images/${p.id}?v=${p.imageVersion}`,
          width: p.imageWidth,
          height: p.imageHeight,
          placeholder: p.placeholder,
        }
      : null,
})

const IdempotencyHeader = z.object({ 'idempotency-key': z.string().min(8).max(128) })

export function productsRoutes(store: (c: Context<AppEnv>) => ProductStore) {
  const router = createRouter().openapi(listProducts, async (c) => {
    const query = c.req.valid('query')
    const page = await cached(
      c.env.CACHE,
      // Public data only. A per-user list would need the user id in the key.
      `products:v1:${JSON.stringify([query.q ?? '', query.cursor ?? '', query.limit])}`,
      (p) => c.executionCtx.waitUntil(p),
      async () => {
        const { items, nextCursor } = await store(c).search(query)
        return { items: items.map(present), nextCursor }
      },
    )
    return c.json(page, 200)
  })

  // Internal routes: plain Hono, so they stay out of the OpenAPI document.
  router.post(
    '/:id/restock',
    auth,
    requirePermission('products:write'),
    rateLimit('user'),
    zValidator('param', ProductParams, onInvalid),
    zValidator('header', IdempotencyHeader, onInvalid),
    zValidator('json', Restock, onInvalid),
    async (c) => {
      const { stock, replayed } = await store(c).restock({
        productId: c.req.valid('param').id,
        quantity: c.req.valid('json').quantity,
        userId: c.get('userId'),
        idempotencyKey: c.req.valid('header')['idempotency-key'],
      })
      if (replayed) c.header('idempotent-replayed', 'true')
      return c.json({ stock })
    },
  )

  // Upload answers 202 at once. Conversion to WebP happens in the queue consumer.
  router.post(
    '/:id/photo',
    auth,
    requirePermission('products:write'),
    rateLimit('user'),
    zValidator('param', ProductParams, onInvalid),
    zValidator('header', IdempotencyHeader, onInvalid),
    async (c) => {
      const { id } = c.req.valid('param')
      if (!(await store(c).find(id))) throw productNotFound()

      const bytes = await c.req.arrayBuffer()
      const unsupported = () =>
        new AppError(415, ERROR_CODES.unsupportedImage, 'Send a JPEG, PNG or WebP image')
      if (bytes.byteLength === 0) throw unsupported()
      // Decode the bytes: the client's content-type header proves nothing.
      const info = await c.env.IMAGES.info(new Blob([bytes]).stream()).catch(() => null)
      if (!info || !PHOTO_FORMATS.includes(info.format)) throw unsupported()

      const key = c.req.valid('header')['idempotency-key']
      const originalKey = `originals/${id}/${await sha256Hex(`${c.get('userId')}:${key}`)}`
      await span('photo.enqueue', async () => {
        await c.env.BUCKET.put(originalKey, bytes)
        // If this fails the client gets an error and retries with the same key.
        await c.env.JOBS.send({ productId: id, originalKey, uploadedAt: Date.now() })
      })
      return c.json({ status: 'processing' }, 202)
    },
  )
  return router
}
