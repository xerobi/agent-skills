import { createRoute, z } from '@hono/zod-openapi'
import type { Context } from 'hono'

import type { AppEnv } from '../../config/env'
import { ERROR_CODES } from '../../constants'
import { AppError } from '../../libs/errors'
import { ErrorResponse, json } from '../../libs/openapi'
import { createRouter } from '../../libs/router'
import { auth } from '../../middleware/auth'
import type { Order } from '../../types'
import type { OrderStore } from './orders.store'
import { CreateOrder, OrderResponse } from './orders.validator'

const createOrder = createRoute({
  method: 'post',
  path: '/',
  security: [{ Bearer: [] }],
  middleware: [auth] as const,
  request: {
    headers: z.object({ 'idempotency-key': z.string().min(8).max(128) }),
    body: { required: true, content: { 'application/json': { schema: CreateOrder } } },
  },
  responses: {
    200: json(OrderResponse, 'Replay of an earlier request'),
    201: json(OrderResponse, 'Order created'),
    400: json(ErrorResponse, 'Invalid request'),
    401: { description: 'Missing or invalid token' },
    404: json(ErrorResponse, 'Product not found'),
    409: json(ErrorResponse, 'Out of stock'),
    422: json(ErrorResponse, 'Idempotency key reused with a different body'),
  },
})

const present = (o: Order) => ({
  id: o.id,
  productId: o.productId,
  quantity: o.quantity,
  createdAt: o.createdAt.toISOString(),
})

export function ordersRoutes(store: (c: Context<AppEnv>) => OrderStore) {
  return createRouter().openapi(createOrder, async (c) => {
    const body = c.req.valid('json')
    const { 'idempotency-key': idempotencyKey } = c.req.valid('header')
    const { order, replayed } = await store(c).place({
      ...body,
      idempotencyKey,
      userId: c.get('userId'),
    })
    if (replayed && (order.productId !== body.productId || order.quantity !== body.quantity)) {
      throw new AppError(422, ERROR_CODES.keyReused, 'Key was used with a different body')
    }
    return c.json(present(order), replayed ? 200 : 201)
  })
}
