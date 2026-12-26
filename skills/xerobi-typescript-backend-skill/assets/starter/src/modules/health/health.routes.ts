import type { Context } from 'hono'

import type { AppEnv } from '../../config/env'
import { createRouter } from '../../libs/router'
import type { ProductStore } from '../products/products.store'

export function healthRoutes(store: (c: Context<AppEnv>) => ProductStore) {
  const router = createRouter()
  // Liveness: the code runs. Readiness: the database answers.
  router.get('/', (c) => c.json({ status: 'ok' }))
  router.get('/ready', async (c) => {
    await store(c).search({ limit: 1 })
    return c.json({ status: 'ready' })
  })
  return router
}
