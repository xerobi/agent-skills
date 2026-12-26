import { createRoute, z } from '@hono/zod-openapi'
import type { Context } from 'hono'

import type { AppEnv } from '../../config/env'
import { errors, json } from '../../libs/openapi'
import { createRouter } from '../../libs/router'
import type { ProductStore } from '../products/products.store'

const Status = z.object({ status: z.enum(['ok', 'ready']).meta({ description: 'Result of the check' }) }).openapi('Health')

const live = createRoute({
  method: 'get',
  path: '/',
  tags: ['Health'],
  operationId: 'getLiveness',
  summary: 'Check that the service runs',
  description: 'Does not touch the database.',
  responses: { 200: json(Status, 'The service runs'), ...errors() },
})

const ready = createRoute({
  method: 'get',
  path: '/ready',
  tags: ['Health'],
  operationId: 'getReadiness',
  summary: 'Check that the service can serve requests',
  description: 'Reads from the database. Used by the deploy script.',
  responses: { 200: json(Status, 'Ready'), ...errors() },
})

export function healthRoutes(store: (c: Context<AppEnv>) => ProductStore) {
  return createRouter()
    .openapi(live, (c) => c.json({ status: 'ok' as const }, 200))
    .openapi(ready, async (c) => {
      await store(c).search({ limit: 1 })
      return c.json({ status: 'ready' as const }, 200)
    })
}
