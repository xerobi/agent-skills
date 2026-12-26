import { drizzle } from 'drizzle-orm/node-postgres'
import { Client } from 'pg'

import { createApp } from './app'
import { pgStore } from './db/store.pg'

type Env = { HYPERDRIVE: Hyperdrive } & Record<string, unknown>

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    // One client per request: Workers cannot share sockets across requests.
    const client = new Client({ connectionString: env.HYPERDRIVE.connectionString })
    await client.connect()
    try {
      const app = createApp(() => pgStore(drizzle(client)))
      return await app.fetch(request, env as never, ctx)
    } finally {
      ctx.waitUntil(client.end())
    }
  },
}
