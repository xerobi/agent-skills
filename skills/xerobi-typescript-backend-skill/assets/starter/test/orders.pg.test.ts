import { readdirSync, readFileSync } from 'node:fs'

import { idgen } from '@xerobi/idgen'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { products } from '../src/database/schema.pg'
import { pgOrderStore } from '../src/modules/orders/orders.store.pg'

// Point this at a disposable database. The suite drops and recreates its tables.
const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 10 })
const db = drizzle(pool)
const store = pgOrderStore(db)

beforeAll(async () => {
  await pool.query('DROP TABLE IF EXISTS orders, products')
  for (const file of readdirSync('migrations/pg').filter((f) => f.endsWith('.sql')).sort()) {
    await pool.query(readFileSync(`migrations/pg/${file}`, 'utf8'))
  }
})
afterAll(() => pool.end())

async function seed(stock: number) {
  const id = idgen.generate('record')
  await db.insert(products).values({ id, name: 'Widget', stock })
  return id
}
const stockOf = async (id: string) =>
  (await db.select().from(products).where(eq(products.id, id)))[0]?.stock
const input = (productId: string, idempotencyKey: string) => ({
  userId: 'usr_test',
  productId,
  quantity: 1,
  idempotencyKey,
})

describe('orders on Postgres', () => {
  it('never oversells under concurrency', async () => {
    const id = await seed(5)
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) => store.place(input(id, `pg-race-${i}`))),
    )
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(5)
    for (const r of results) if (r.status === 'rejected') expect(r.reason.code).toBe('out_of_stock')
    expect(await stockOf(id)).toBe(0)
  })

  it('applies a repeated idempotency key once', async () => {
    const id = await seed(5)
    const results = await Promise.all(Array.from({ length: 10 }, () => store.place(input(id, 'pg-same-key'))))
    expect(results.filter((r) => !r.replayed)).toHaveLength(1)
    expect(await stockOf(id)).toBe(4)
  })

  it('maps an unknown product', async () => {
    await expect(store.place(input(idgen.generate('record'), 'pg-missing'))).rejects.toMatchObject({
      code: 'product_not_found',
    })
  })
})
