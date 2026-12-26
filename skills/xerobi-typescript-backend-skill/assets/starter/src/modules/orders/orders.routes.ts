import { createRoute, z } from '@hono/zod-openapi'
import type { Context } from 'hono'

import type { AppEnv } from '../../config/env'
import { keyReused } from '../../libs/errors'
import { ErrorResponse, json } from '../../libs/openapi'
import { createRouter } from '../../libs/router'
import { span } from '../../libs/tracing'
import { auth } from '../../middleware/auth'
import { rateLimit } from '../../middleware/rate-limit'
import { requirePermission } from '../../middleware/rbac'
import type { Order } from '../../types'
import type { OrderStore } from './orders.store'
import { CreateOrder, OrderList, OrderQuery, OrderResponse } from './orders.validator'

const createOrder = createRoute({
  method: 'post',
  path: '/',
  security: [{ Bearer: [] }],
  middleware: [auth, requirePermission('orders:create'), rateLimit('user')] as const,
  request: {
    headers: z.object({ 'idempotency-key': z.string().min(8).max(128) }),
    body: { required: true, content: { 'application/json': { schema: CreateOrder } } },
  },
  responses: {
    200: json(OrderResponse, 'Replay of an earlier request'),
    201: json(OrderResponse, 'Order created'),
    400: json(ErrorResponse, 'Invalid request'),
    401: json(ErrorResponse, 'Missing or invalid credentials'),
    403: json(ErrorResponse, 'Role lacks permission'),
    429: json(ErrorResponse, 'Too many requests'),
    404: json(ErrorResponse, 'Product not found'),
    409: json(ErrorResponse, 'Out of stock'),
    422: json(ErrorResponse, 'Idempotency key reused with a different body'),
  },
})

const listOrders = createRoute({
  method: 'get',
  path: '/',
  security: [{ Bearer: [] }],
  middleware: [auth, requirePermission('orders:read')] as const,
  request: { query: OrderQuery },
  responses: {
    200: json(OrderList, 'Your orders, newest first'),
    400: json(ErrorResponse, 'Invalid query'),
    401: json(ErrorResponse, 'Missing or invalid credentials'),
    403: json(ErrorResponse, 'Role lacks permission'),
  },
})

const present = (o: Order) => ({
  id: o.id,
  productId: o.productId,
  quantity: o.quantity,
  createdAt: o.createdAt.toISOString(),
})

export function ordersRoutes(store: (c: Context<AppEnv>) => OrderStore) {
  return createRouter()
    .openapi(listOrders, async (c) => {
      // Always scoped to the caller: there is no userId parameter to tamper with.
      const page = await store(c).list(c.get('userId'), c.req.valid('query'))
      const items = page.items.map((o) => ({ ...o, createdAt: o.createdAt.toISOString() }))
      return c.json({ items, nextCursor: page.nextCursor }, 200)
    })
    .openapi(createOrder, async (c) => {
      const body = c.req.valid('json')
      const { 'idempotency-key': idempotencyKey } = c.req.valid('header')
      const { order, replayed } = await span('order.place', () =>
        store(c).place({ ...body, idempotencyKey, userId: c.get('userId') }),
      )
      if (replayed && (order.productId !== body.productId || order.quantity !== body.quantity)) {
        throw keyReused()
      }
      return c.json(present(order), replayed ? 200 : 201)
    })
}
