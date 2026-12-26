import { readdirSync, readFileSync } from 'node:fs'

import { idgen } from '@xerobi/idgen'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { products } from '../src/database/schema.pg'
import { pgOrderStore } from '../src/modules/orders/orders.store.pg'
import { pgProductStore } from '../src/modules/products/products.store.pg'

// Point this at a disposable database. The suite drops and recreates its tables.
const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 10 })
const db = drizzle(pool)
const store = pgOrderStore(db)

beforeAll(async () => {
  await pool.query('DROP TABLE IF EXISTS stock_adjustments, orders, products')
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

describe('products on Postgres', () => {
  const products_ = pgProductStore(db)

  it('restocks once per key', async () => {
    const id = await seed(1)
    const restock = (quantity: number) =>
      products_.restock({ productId: id, quantity, userId: 'usr_test', idempotencyKey: 'pg-restock' })
    const results = await Promise.all(Array.from({ length: 8 }, () => restock(10)))
    expect(results.filter((r) => !r.replayed)).toHaveLength(1)
    expect(await stockOf(id)).toBe(11)
    await expect(restock(11)).rejects.toMatchObject({ code: 'idempotency_key_reused' })
  })

  it('searches literally, pages orders with names and ignores stale photos', async () => {
    const id = await seed(5)
    await store.place(input(id, 'pg-list-1'))
    await store.place(input(id, 'pg-list-2'))
    expect((await products_.search({ q: '%', limit: 5 })).items).toHaveLength(0)
    expect((await products_.search({ q: 'widg', limit: 1 })).nextCursor).not.toBeNull()
    const first = await store.list('usr_test', { limit: 1 })
    const second = await store.list('usr_test', { limit: 1, cursor: first.nextCursor! })
    expect(second.items[0]!.id).not.toBe(first.items[0]!.id)
    expect(first.items[0]!.productName).toBe('Widget')
    const photo = { key: 'new', width: 1, height: 1, placeholder: 'x', version: Date.now() }
    await products_.setPhoto(id, photo)
    await products_.setPhoto(id, { ...photo, key: 'old', version: photo.version - 1 })
    expect((await products_.find(id))?.imageKey).toBe('new')
  })
})
