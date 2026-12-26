import { createRoute } from '@hono/zod-openapi'
import type { Context } from 'hono'

import type { AppEnv } from '../../config/env'
import { ERROR_CODES, PHOTO_FORMATS } from '../../constants'
import { cached } from '../../libs/cache'
import { AppError, productNotFound } from '../../libs/errors'
import { binary, errors, header, IdempotencyHeader, json, signedIn } from '../../libs/openapi'
import { createRouter } from '../../libs/router'
import { span } from '../../libs/tracing'
import { auth } from '../../middleware/auth'
import { rateLimit } from '../../middleware/rate-limit'
import { requirePermission } from '../../middleware/rbac'
import type { Product } from '../../types'
import { sha256Hex } from '../../utils'
import type { ProductStore } from './products.store'
import {
  Accepted,
  ProductList,
  ProductParams,
  ProductQuery,
  Restock,
  StockResponse,
} from './products.validator'

const listProducts = createRoute({
  method: 'get',
  path: '/',
  tags: ['Products'],
  operationId: 'listProducts',
  summary: 'List or search products',
  description: 'Public. Results are cached for up to 60 seconds.',
  request: { query: ProductQuery },
  responses: { 200: json(ProductList, 'A page of products'), ...errors(400) },
})

const restockProduct = createRoute({
  method: 'post',
  path: '/{id}/restock',
  tags: ['Products'],
  operationId: 'restockProduct',
  summary: 'Add stock',
  description: 'Needs `products:write` (admin). Applied once per user and idempotency key.',
  security: signedIn,
  middleware: [auth, requirePermission('products:write'), rateLimit('user')] as const,
  request: {
    params: ProductParams,
    headers: IdempotencyHeader,
    body: { required: true, content: { 'application/json': { schema: Restock } } },
  },
  responses: {
    200: {
      ...json(StockResponse, 'Stock after the change'),
      headers: { 'idempotent-replayed': header('`true` when this key was already applied') },
    },
    ...errors(400, 401, 403, 404, 413, 422),
  },
})

const uploadPhoto = createRoute({
  method: 'post',
  path: '/{id}/photo',
  tags: ['Products'],
  operationId: 'uploadProductPhoto',
  summary: 'Upload a product photo',
  description:
    'Needs `products:write` (admin). Send the file as the body, at most 5 MB. It is converted to WebP ' +
    'in the background and appears in the product list shortly after.',
  security: signedIn,
  middleware: [auth, requirePermission('products:write'), rateLimit('user')] as const,
  request: {
    params: ProductParams,
    headers: IdempotencyHeader,
    body: {
      required: true,
      description: 'The image file',
      content: { 'image/jpeg': { schema: binary }, 'image/png': { schema: binary }, 'image/webp': { schema: binary } },
    },
  },
  responses: { 202: json(Accepted, 'Queued for processing'), ...errors(400, 401, 403, 404, 413, 415) },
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

export function productsRoutes(store: (c: Context<AppEnv>) => ProductStore) {
  return createRouter()
    .openapi(listProducts, async (c) => {
      const query = c.req.valid('query')
      const page = await cached(
        c.env.CACHE,
        // Public data only. A per-user list would need the user id in the key.
        `products:v2:${JSON.stringify([query.q ?? '', query.cursor ?? '', query.limit])}`,
        (p) => c.executionCtx.waitUntil(p),
        async () => {
          const { items, nextCursor } = await store(c).search(query)
          return { items: items.map(present), nextCursor }
        },
      )
      return c.json(page, 200)
    })
    .openapi(restockProduct, async (c) => {
      const { stock, replayed } = await store(c).restock({
        productId: c.req.valid('param').id,
        quantity: c.req.valid('json').quantity,
        userId: c.get('userId'),
        idempotencyKey: c.req.valid('header')['idempotency-key'],
      })
      if (replayed) c.header('idempotent-replayed', 'true')
      return c.json({ stock }, 200)
    })
    // Upload answers 202 at once. Conversion to WebP happens in the queue consumer.
    .openapi(uploadPhoto, async (c) => {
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
      return c.json({ status: 'processing' as const }, 202)
    })
}
