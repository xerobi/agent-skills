import { createApp } from './libs/create-app'
import { d1OrderStore } from './modules/orders/orders.store.d1'
import { d1ProductStore } from './modules/products/products.store.d1'

const db = (env: unknown) => (env as { DB: D1Database }).DB

export default createApp({
  orders: (c) => d1OrderStore(db(c.env)),
  products: (c) => d1ProductStore(db(c.env)),
})
