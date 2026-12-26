import { createRoute } from '@hono/zod-openapi'
import type { Context } from 'hono'

import type { AppEnv } from '../../config/env'
import { ERROR_CODES } from '../../constants'
import { AppError } from '../../libs/errors'
import { binary, errors, header } from '../../libs/openapi'
import { createRouter } from '../../libs/router'
import { ProductParams } from '../products/products.validator'
import type { ProductStore } from '../products/products.store'
import { ImageQuery } from './images.validator'

const getImage = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Images'],
  operationId: 'getProductImage',
  summary: 'Get a resized product photo',
  description: 'Public. Returns WebP, cached for a year under its versioned URL.',
  request: { params: ProductParams, query: ImageQuery },
  responses: {
    200: {
      description: 'The image',
      content: { 'image/webp': { schema: binary } },
      headers: { 'cache-control': header('Long lived and immutable') },
    },
    302: { description: 'The version is old: follow to the current one', headers: { location: header('Current image URL') } },
    ...errors(400, 404),
  },
})

export function imagesRoutes(store: (c: Context<AppEnv>) => ProductStore) {
  return createRouter().openapi(getImage, async (c) => {
    const { w, v } = c.req.valid('query')
    // The key holds only validated parts, so junk parameters cannot bypass the cache.
    const key = new Request(`${new URL(c.req.url).origin}${c.req.path}?w=${w}&v=${v}`)
    const hit = await caches.default.match(key)
    if (hit) return new Response(hit.body, hit)

    // Only cache misses are limited, so a page full of images is not throttled.
    const ip = c.req.header('cf-connecting-ip') ?? 'unknown'
    if (!(await c.env.RATE_LIMITER.limit({ key: `image-miss:${ip}` })).success) {
      throw new AppError(429, ERROR_CODES.rateLimited, 'Too many requests')
    }

    const product = await store(c).find(c.req.valid('param').id)
    const object = product?.imageKey ? await c.env.BUCKET.get(product.imageKey) : null
    if (!product || !object) throw new AppError(404, ERROR_CODES.notFound, 'Image not found')
    // An old or invented version costs no transformation.
    if (v !== product.imageVersion) {
      return c.redirect(`${c.req.path}?v=${product.imageVersion}&w=${w}`, 302)
    }

    const output = await c.env.IMAGES.input(object.body)
      .transform({ width: w, fit: 'scale-down' })
      .output({ format: 'image/webp', quality: 80 })
    const response = new Response(output.response().body, {
      headers: {
        'content-type': 'image/webp',
        // A new photo gets a new `v`, so this URL never needs to change.
        'cache-control': 'public, max-age=31536000, immutable',
      },
    })
    c.executionCtx.waitUntil(caches.default.put(key, response.clone()))
    return response
  })
}
