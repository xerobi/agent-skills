import { drizzle } from 'drizzle-orm/node-postgres'
import { Client } from 'pg'

import { createApp } from './libs/create-app'
import { pgOrderStore } from './modules/orders/orders.store.pg'
import { pgProductStore } from './modules/products/products.store.pg'

type Env = { HYPERDRIVE: Hyperdrive } & Record<string, unknown>

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    // One client per request: Workers cannot share sockets across requests.
    const client = new Client({ connectionString: env.HYPERDRIVE.connectionString })
    await client.connect()
    try {
      const db = drizzle(client)
      const app = createApp({ orders: () => pgOrderStore(db), products: () => pgProductStore(db) })
      return await app.fetch(request, env as never, ctx)
    } finally {
      ctx.waitUntil(client.end())
    }
  },
}
