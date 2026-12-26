import type { Context } from 'hono'

import type { AppEnv } from '../config/env'
import { errorHandler } from '../middleware/error-handler'
import { requestLog } from '../middleware/request-log'
import { security } from '../middleware/security'
import { authRoutes } from '../modules/auth/auth.routes'
import { healthRoutes } from '../modules/health/health.routes'
import { imagesRoutes } from '../modules/images/images.routes'
import { ordersRoutes } from '../modules/orders/orders.routes'
import type { OrderStore } from '../modules/orders/orders.store'
import { productsRoutes } from '../modules/products/products.routes'
import type { ProductStore } from '../modules/products/products.store'
import { mountDocs } from './openapi'
import { createRouter } from './router'

export type Stores = {
  orders: (c: Context<AppEnv>) => OrderStore
  products: (c: Context<AppEnv>) => ProductStore
}

export function createApp(stores: Stores) {
  const app = createRouter()
  app.use(requestLog, security)
  app.route('/health', healthRoutes(stores.products))
  app.route('/auth', authRoutes())
  app.route('/orders', ordersRoutes(stores.orders))
  app.route('/products', productsRoutes(stores.products))
  app.route('/images', imagesRoutes(stores.products))
  mountDocs(app)
  app.onError(errorHandler)
  return app
}
