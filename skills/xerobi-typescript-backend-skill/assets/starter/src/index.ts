import type { Bindings } from './config/env'
import { createApp } from './libs/create-app'
import { d1OrderStore } from './modules/orders/orders.store.d1'
import { consumePhotoJobs } from './modules/products/products.photo-job'
import { d1ProductStore } from './modules/products/products.store.d1'
import type { PhotoJob } from './types'

type Env = Bindings & { DB: D1Database }

const app = createApp({
  orders: (c) => d1OrderStore((c.env as Env).DB),
  products: (c) => d1ProductStore((c.env as Env).DB),
})

export default {
  fetch: app.fetch,
  queue: (batch, env) => consumePhotoJobs(batch, env, d1ProductStore(env.DB)),
} satisfies ExportedHandler<Env, PhotoJob>
