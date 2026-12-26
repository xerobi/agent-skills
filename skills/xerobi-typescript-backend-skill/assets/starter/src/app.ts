import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { zValidator } from '@hono/zod-validator'
import { Scalar } from '@scalar/hono-api-reference'
import { idgen } from '@xerobi/idgen'
import type { Context } from 'hono'
import { bearerAuth } from 'hono/bearer-auth'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'
import { timingSafeEqual } from 'hono/utils/buffer'

import { AppError } from './errors'
import type { Order, OrderStore } from './orders'

export type AppEnv = {
  Bindings: { API_TOKEN: string; API_USER_ID: string; ALLOWED_ORIGINS: string; DOCS_ENABLED?: string }
  Variables: { userId: string; requestId: string }
}

const Id = (kind: 'order' | 'record') =>
  z.string().refine((v) => idgen.is(kind, v), { error: `Invalid ${kind} id` })

const CreateOrder = z
  .strictObject({ productId: Id('record'), quantity: z.int().min(1).max(100) })
  .openapi('CreateOrder')

const OrderOut = z
  .object({ id: z.string(), productId: z.string(), quantity: z.int(), createdAt: z.iso.datetime() })
  .openapi('Order')

const ErrorOut = z
  .object({ error: z.object({ code: z.string(), message: z.string(), requestId: z.string() }) })
  .openapi('Error')

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  description,
  content: { 'application/json': { schema } },
})

const createOrder = createRoute({
  method: 'post',
  path: '/orders',
  security: [{ Bearer: [] }],
  request: {
    headers: z.object({ 'idempotency-key': z.string().min(8).max(128) }),
    body: { required: true, content: { 'application/json': { schema: CreateOrder } } },
  },
  responses: {
    200: json(OrderOut, 'Replay of an earlier request'),
    201: json(OrderOut, 'Order created'),
    400: json(ErrorOut, 'Invalid request'),
    401: { description: 'Missing or invalid token' },
    404: json(ErrorOut, 'Product not found'),
    409: json(ErrorOut, 'Out of stock'),
    422: json(ErrorOut, 'Idempotency key reused with a different body'),
  },
})

const present = (o: Order) => ({
  id: o.id,
  productId: o.productId,
  quantity: o.quantity,
  createdAt: o.createdAt.toISOString(),
})

function fail(c: Context, status: 400 | 404 | 409 | 413 | 415 | 422 | 500, code: string, message: string) {
  return c.json({ error: { code, message, requestId: c.get('requestId') as string } }, status)
}

export function createApp(store: (c: Context<AppEnv>) => OrderStore) {
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: (result, c) => {
      if (!result.success) return fail(c, 400, 'validation_failed', z.prettifyError(result.error))
    },
  })

  app.use(requestId({ generator: () => idgen.generate('request') }))
  app.use(secureHeaders())
  app.use(
    cors({
      origin: (origin, c) =>
        (c.env.ALLOWED_ORIGINS as string).split(',').includes(origin) ? origin : null,
      allowHeaders: ['authorization', 'content-type', 'idempotency-key'],
    }),
  )
  app.use(bodyLimit({ maxSize: 64 * 1024, onError: (c) => fail(c, 413, 'too_large', 'Body too large') }))

  const auth = bearerAuth<AppEnv>({
    verifyToken: async (token, c) => {
      if (!c.env.API_TOKEN || !(await timingSafeEqual(token, c.env.API_TOKEN))) return false
      c.set('userId', c.env.API_USER_ID)
      return true
    },
  })
  app.use('/orders/*', auth)
  app.use('/products/*', auth)

  app.openapi(createOrder, async (c) => {
    const body = c.req.valid('json')
    const { 'idempotency-key': idempotencyKey } = c.req.valid('header')
    const { order, replayed } = await store(c).place({
      ...body,
      idempotencyKey,
      userId: c.get('userId'),
    })
    if (replayed && (order.productId !== body.productId || order.quantity !== body.quantity)) {
      throw new AppError(422, 'idempotency_key_reused', 'Key was used with a different body')
    }
    return c.json(present(order), replayed ? 200 : 201)
  })

  // A route that does not need to appear in the OpenAPI document.
  app.post(
    '/products/:id/restock',
    zValidator('param', z.object({ id: Id('record') }), (r, c) => {
      if (!r.success) return fail(c, 400, 'validation_failed', z.prettifyError(r.error))
    }),
    zValidator('json', z.strictObject({ quantity: z.int().min(1).max(10_000) }), (r, c) => {
      if (!r.success) return fail(c, 400, 'validation_failed', z.prettifyError(r.error))
    }),
    async (c) => {
      const stock = await store(c).restock(c.req.valid('param').id, c.req.valid('json').quantity)
      return c.json({ stock })
    },
  )

  app.openAPIRegistry.registerComponent('securitySchemes', 'Bearer', { type: 'http', scheme: 'bearer' })

  app.use('/openapi.json', async (c, next) => (c.env.DOCS_ENABLED === 'true' ? next() : c.notFound()))
  app.use('/docs', async (c, next) => (c.env.DOCS_ENABLED === 'true' ? next() : c.notFound()))
  app.doc31('/openapi.json', { openapi: '3.1.0', info: { title: 'Orders API', version: '1.0.0' } })
  app.get('/docs', Scalar({ url: '/openapi.json', pageTitle: 'Orders API' }))

  app.onError((error, c) => {
    if (error instanceof AppError) return fail(c, error.status as 404, error.code, error.message)
    if (error instanceof HTTPException) return error.getResponse()
    console.error(JSON.stringify({ requestId: c.get('requestId'), error: String(error.stack) }))
    return fail(c, 500, 'internal_error', 'Internal error')
  })

  return app
}
