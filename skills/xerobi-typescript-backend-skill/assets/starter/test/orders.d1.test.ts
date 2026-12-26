import { applyD1Migrations } from 'cloudflare:test'
import { env, exports } from 'cloudflare:workers'
import { idgen } from '@xerobi/idgen'
import { beforeAll, describe, expect, it } from 'vitest'

const testEnv = env as unknown as { DB: D1Database; TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1] }
const worker = (exports as unknown as { default: Fetcher }).default

beforeAll(() => applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS))

async function seed(stock: number) {
  const id = idgen.generate('record')
  await testEnv.DB.prepare('INSERT INTO products (id, name, stock) VALUES (?, ?, ?)').bind(id, 'Widget', stock).run()
  return id
}

const stockOf = async (id: string) =>
  (await testEnv.DB.prepare('SELECT stock FROM products WHERE id = ?').bind(id).first<{ stock: number }>())?.stock

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  worker.fetch(`https://api.test${path}`, {
    method: 'POST',
    headers: { authorization: 'Bearer test-token', 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

const order = (productId: string, key: string, quantity = 1) =>
  post('/orders', { productId, quantity }, { 'idempotency-key': key })

describe('orders on D1', () => {
  it('never oversells under concurrency', async () => {
    const id = await seed(5)
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) => order(id, `race-key-${i}`)))
    const statuses = results.map((r) => r.status)
    expect(statuses.filter((s) => s === 201)).toHaveLength(5)
    expect(statuses.filter((s) => s === 409)).toHaveLength(15)
    expect(await stockOf(id)).toBe(0)
  })

  it('applies a repeated idempotency key once', async () => {
    const id = await seed(5)
    const results = await Promise.all(Array.from({ length: 10 }, () => order(id, 'same-key-123')))
    expect(results.filter((r) => r.status === 201)).toHaveLength(1)
    expect(results.filter((r) => r.status === 200)).toHaveLength(9)
    expect(await stockOf(id)).toBe(4)
  })

  it('rejects a reused key with another body', async () => {
    const id = await seed(5)
    await order(id, 'reuse-key-1', 1)
    expect((await order(id, 'reuse-key-1', 2)).status).toBe(422)
  })

  it('maps unknown product, bad input, unknown field and missing token', async () => {
    const id = await seed(1)
    expect((await order(idgen.generate('record'), 'missing-key-1')).status).toBe(404)
    expect((await order('nope', 'invalid-key-1')).status).toBe(400)
    expect((await post('/orders', { productId: id, quantity: 1, price: 0 }, { 'idempotency-key': 'extra-key-1' })).status).toBe(400)
    expect((await order(id, 'token-key-1')).status).toBe(201)
    expect((await worker.fetch('https://api.test/orders', { method: 'POST' })).status).toBe(401)
  })

  it('restocks and serves the docs', async () => {
    const id = await seed(1)
    const res = await post(`/products/${id}/restock`, { quantity: 4 }, { 'idempotency-key': 'restock-docs-1' })
    expect(await res.json()).toEqual({ stock: 5 })
    const doc = (await (await worker.fetch('https://api.test/openapi.json')).json()) as { paths: object }
    expect(Object.keys(doc.paths).sort()).toEqual(['/orders', '/products'])
    expect(Object.keys((doc as unknown as { components: { schemas: object } }).components.schemas).sort()).toEqual(
      ['CreateOrder', 'Error', 'Order', 'OrderList', 'OrderSummary', 'Product', 'ProductList'],
    )
    expect((await worker.fetch('https://api.test/docs')).status).toBe(200)
  })

  it('does not reflect unknown origins', async () => {
    const res = await worker.fetch('https://api.test/docs', { headers: { origin: 'https://evil.example' } })
    expect(res.headers.get('access-control-allow-origin')).toBeNull()
  })
})
