import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Client } from 'pg'

import type { Bindings } from './config/env'
import { createApp } from './libs/create-app'
import { pgOrderStore } from './modules/orders/orders.store.pg'
import { consumePhotoJobs } from './modules/products/products.photo-job'
import { pgProductStore } from './modules/products/products.store.pg'
import type { PhotoJob } from './types'

type Env = Bindings & { HYPERDRIVE: Hyperdrive }

// One client per invocation: Workers cannot share sockets across requests.
// Hyperdrive does the pooling. It connects on first use, so health checks,
// cache hits and rejected requests never touch the database.
async function withDb<T>(
  env: Env,
  ctx: ExecutionContext,
  work: (db: () => Promise<NodePgDatabase>) => T | Promise<T>,
) {
  let client: Client | undefined
  let connected: Promise<NodePgDatabase> | undefined
  const db = () => {
    connected ??= (async () => {
      client = new Client({
        connectionString: env.HYPERDRIVE.connectionString,
        connectionTimeoutMillis: 3000,
        query_timeout: 5000,
      })
      await client.connect()
      return drizzle(client)
    })()
    return connected
  }
  try {
    return await work(db)
  } finally {
    if (client) ctx.waitUntil(client.end())
  }
}

/** Defers the connection until a store method is called. */
function lazy<S extends object>(db: () => Promise<NodePgDatabase>, make: (db: NodePgDatabase) => S) {
  return new Proxy({} as S, {
    get: (_, method) =>
      async (...args: unknown[]) => {
        const store = make(await db())
        return (store[method as keyof S] as (...a: unknown[]) => unknown)(...args)
      },
  })
}

export default {
  fetch: (request, env, ctx) =>
    withDb(env, ctx, (db) =>
      createApp({
        orders: () => lazy(db, pgOrderStore),
        products: () => lazy(db, pgProductStore),
      }).fetch(request, env, ctx),
    ),
  queue: (batch, env, ctx) =>
    withDb(env, ctx, (db) => consumePhotoJobs(batch, env, lazy(db, pgProductStore))),
} satisfies ExportedHandler<Env, PhotoJob>
