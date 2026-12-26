import { zValidator } from '@hono/zod-validator'
import type { Context } from 'hono'

import type { AppEnv } from '../../config/env'
import { createRouter, onInvalid } from '../../libs/router'
import { auth } from '../../middleware/auth'
import type { ProductStore } from './products.store'
import { ProductParams, Restock } from './products.validator'

// Internal route: plain Hono, so it stays out of the OpenAPI document.
export function productsRoutes(store: (c: Context<AppEnv>) => ProductStore) {
  const router = createRouter()
  router.post(
    '/:id/restock',
    auth,
    zValidator('param', ProductParams, onInvalid),
    zValidator('json', Restock, onInvalid),
    async (c) => {
      const stock = await store(c).restock(c.req.valid('param').id, c.req.valid('json').quantity)
      return c.json({ stock })
    },
  )
  return router
}
