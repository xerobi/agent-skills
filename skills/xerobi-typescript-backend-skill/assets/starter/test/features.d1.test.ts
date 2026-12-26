import { applyD1Migrations, createExecutionContext, createMessageBatch, getQueueResult } from 'cloudflare:test'
import { env, exports } from 'cloudflare:workers'
import { uuidgen } from '@xerobi/idgen'
import { beforeAll, describe, expect, it } from 'vitest'

import worker from '../src/index'
import type { PhotoJob } from '../src/types'

const testEnv = env as unknown as Parameters<typeof worker.queue>[1] & {
  TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1]
}
const http = (exports as unknown as { default: Fetcher }).default
const bearer = { authorization: 'Bearer test-token' }
const ORIGIN = 'https://app.example.com'

beforeAll(() => applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS))

async function seed(name = 'Widget', stock = 5) {
  const id = uuidgen.v4()
  await testEnv.DB.prepare('INSERT INTO products (id, public_id, name, stock) VALUES (?, ?, ?, ?)')
    .bind(uuidgen.v7(), id, name, stock)
    .run()
  return id
}
const call = (path: string, init: RequestInit = {}) => http.fetch(`https://api.test${path}`, init)
const restock = (id: string, key: string, quantity: number, headers: Record<string, string> = bearer) =>
  call(`/products/${id}/restock`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key, ...headers },
    body: JSON.stringify({ quantity }),
  })
type List = { items: { id: string; name: string; image: { url: string; width: number; height: number; placeholder: string } | null }[]; nextCursor: string | null }
const list = async (query: string) => (await (await call(`/products?${query}`)).json()) as List

/** A customer session cookie, signed by the app itself. */
async function customerCookie() {
  const { Hono } = await import('hono')
  const { startSession } = await import('../src/libs/session')
  const app = new Hono().get('/', async (c) => {
    await startSession(c as never, 'usr_customer', 'customer')
    return c.body(null)
  })
  const res = await app.request('https://api.test/', {}, testEnv)
  return res.headers.get('set-cookie')!.split(';')[0]!
}

describe('sessions and roles', () => {
  it('sets a hardened cookie that authenticates', async () => {
    const res = await call('/auth/session', { method: 'POST', headers: bearer })
    expect(res.status).toBe(204)
    const cookie = res.headers.get('set-cookie')!
    for (const part of ['__Host-session=', 'HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) expect(cookie).toContain(part)
    expect((await call('/orders', { headers: { cookie: cookie.split(';')[0]! } })).status).toBe(200)
    expect((await call('/orders', { headers: { cookie: cookie.split(';')[0]!.replace('usr_test', 'usr_evil') } })).status).toBe(401)
  })

  it('forbids a customer from restocking and blocks cross-site writes', async () => {
    const id = await seed()
    const cookie = await customerCookie()
    expect((await restock(id, 'customer-key', 1, { cookie, origin: ORIGIN })).status).toBe(403)
    const forged = await call('/auth/session', { method: 'DELETE', headers: { cookie, origin: 'https://evil.example' } })
    expect(forged.status).toBe(403)
    expect((await call('/auth/session', { method: 'DELETE', headers: { cookie, origin: ORIGIN } })).status).toBe(204)
  })
})

describe('idempotent restock', () => {
  it('adds once under concurrent retries and rejects a changed body', async () => {
    const id = await seed('Bolt', 1)
    const results = await Promise.all(Array.from({ length: 8 }, () => restock(id, 'restock-same', 10)))
    expect(results.map((r) => r.status)).toEqual(Array(8).fill(200))
    expect(results.filter((r) => r.headers.get('idempotent-replayed') === null)).toHaveLength(1)
    for (const r of results) expect(await r.json()).toEqual({ stock: 11 })
    expect((await restock(id, 'restock-same', 11)).status).toBe(422)
    expect((await restock(uuidgen.v4(), 'restock-missing', 1)).status).toBe(404)
  })
})

describe('search and pagination', () => {
  it('treats input as data, not SQL or wildcards', async () => {
    await seed('Percent 100% cotton')
    await seed('Plain cotton')
    expect((await list(`q=${encodeURIComponent("'; DROP TABLE products; --")}`)).items).toHaveLength(0)
    expect((await list(`q=${encodeURIComponent('0%')}`)).items.map((p) => p.name)).toEqual(['Percent 100% cotton'])
    expect((await list('q=__')).items).toHaveLength(0)
    expect((await call('/products?q=a')).status).toBe(400)
  })

  it('pages through every row once', async () => {
    for (let i = 0; i < 5; i++) await seed(`Pager ${i}`)
    const seen: string[] = []
    let cursor: string | null = null
    do {
      const page: List = await list(`q=pager&limit=2${cursor ? `&cursor=${cursor}` : ''}`)
      seen.push(...page.items.map((p) => p.name))
      cursor = page.nextCursor
    } while (cursor)
    expect(seen.sort()).toEqual(['Pager 0', 'Pager 1', 'Pager 2', 'Pager 3', 'Pager 4'])
  })

  it('serves a repeated query from KV', async () => {
    await seed('Cachey')
    await list('q=cachey')
    await expect.poll(async () => (await testEnv.CACHE.list({ prefix: 'products:v2:["cachey"' })).keys.length).toBe(1)
    await seed('Cachey two')
    expect((await list('q=cachey')).items).toHaveLength(1)
  })

  it('lists only my orders with product names', async () => {
    const id = await seed('Joined', 50)
    for (let i = 0; i < 3; i++) {
      await call('/orders', {
        method: 'POST',
        headers: { ...bearer, 'content-type': 'application/json', 'idempotency-key': `list-order-${i}` },
        body: JSON.stringify({ productId: id, quantity: 1 }),
      })
    }
    type Orders = { items: { id: string; productName: string }[]; nextCursor: string | null }
    const first = (await (await call('/orders?limit=2', { headers: bearer })).json()) as Orders
    const second = (await (await call(`/orders?limit=2&cursor=${first.nextCursor}`, { headers: bearer })).json()) as Orders
    const all = [...first.items, ...second.items]
    expect(new Set(all.map((o) => o.id)).size).toBe(3)
    expect(all.every((o) => o.productName === 'Joined')).toBe(true)
    const other = (await (await call('/orders', { headers: { cookie: await customerCookie() } })).json()) as Orders
    expect(other.items).toEqual([])
  })
})

// 2x1 red PNG
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAD0lEQVQImWP4z8Dwn4EBAAj+Af/KOtJRAAAAAElFTkSuQmCC'), (c) => c.charCodeAt(0))
const upload = (id: string, body: BodyInit, key: string) =>
  call(`/products/${id}/photo`, { method: 'POST', headers: { ...bearer, 'content-type': 'image/png', 'idempotency-key': key }, body })

describe('photos', () => {
  it('rejects a non-image', async () => {
    expect((await upload(await seed(), 'not an image', 'photo-bad-1')).status).toBe(415)
  })

  it('converts to WebP in the queue consumer and serves it cached', async () => {
    const id = await seed('Photogenic')
    expect((await upload(id, PNG, 'photo-good-1')).status).toBe(202)

    // Run the consumer by hand, twice, as at-least-once delivery may.
    const originals = await testEnv.BUCKET.list({ prefix: `originals/${id}/` })
    const job: PhotoJob = { productId: id, originalKey: originals.objects[0]!.key, uploadedAt: Date.now() }
    for (const attempt of [1, 2]) {
      const batch = createMessageBatch<PhotoJob>('orders-jobs', [{ id: `m${attempt}`, timestamp: new Date(), attempts: attempt, body: job }])
      const ctx = createExecutionContext()
      await worker.queue(batch, testEnv)
      expect((await getQueueResult(batch, ctx)).explicitAcks).toEqual([`m${attempt}`])
    }

    const [product] = (await list('q=photogenic')).items
    expect(product!.image).toMatchObject({ width: 2, height: 1 })
    expect(product!.image!.placeholder).toMatch(/^data:image\/webp;base64,/)

    const image = await call(`${product!.image!.url}&w=320`)
    expect(image.status).toBe(200)
    expect(image.headers.get('content-type')).toBe('image/webp')
    expect(image.headers.get('cache-control')).toContain('immutable')
    expect(image.headers.get('cross-origin-resource-policy')).toBe('cross-origin')
    expect(new TextDecoder().decode((await image.arrayBuffer()).slice(8, 12))).toBe('WEBP')
    expect((await call(`${product!.image!.url}&w=321`)).status).toBe(400)
    const stale = await call(`/images/${id}?v=1&w=320`, { redirect: 'manual' })
    expect(stale.status).toBe(302)
    expect(stale.headers.get('location')).toBe(`${product!.image!.url}&w=320`)
  })
})

describe('ids', () => {
  it('never sends an internal key to a client', async () => {
    const id = await seed('Secretive', 9)
    const bodies = [
      await (await call('/orders', {
        method: 'POST',
        headers: { ...bearer, 'content-type': 'application/json', 'idempotency-key': 'id-leak-1' },
        body: JSON.stringify({ productId: id, quantity: 1 }),
      })).text(),
      await (await call('/orders?limit=50', { headers: bearer })).text(),
      await (await call('/products?q=secretive')).text(),
    ].join()
    const { results } = await testEnv.DB.prepare('SELECT id FROM products UNION SELECT id FROM orders').all<{ id: string }>()
    expect(results.length).toBeGreaterThan(1)
    for (const row of results) {
      expect(uuidgen.is(row.id, 7)).toBe(true)
      expect(bodies).not.toContain(row.id)
    }
    expect(uuidgen.is(JSON.parse(bodies.slice(0, bodies.indexOf('}') + 1)).id, 4)).toBe(true)
  })

  it('does not accept an internal key as an id', async () => {
    await seed('Keyed')
    const row = await testEnv.DB.prepare('SELECT id FROM products WHERE name = ?').bind('Keyed').first<{ id: string }>()
    expect((await restock(row!.id, 'internal-key-1', 1)).status).toBe(400)
  })
})

describe('operations', () => {
  it('answers health checks', async () => {
    expect((await call('/health')).status).toBe(200)
    expect((await call('/health/ready')).status).toBe(200)
  })

  it('rate limits one address without affecting others', async () => {
    const from = (ip: string) => call('/health', { headers: { 'cf-connecting-ip': ip } })
    const results = await Promise.all(Array.from({ length: 130 }, () => from('203.0.113.9')))
    expect(results.some((r) => r.status === 429)).toBe(true)
    expect((await from('203.0.113.10')).status).toBe(200)
  })
})
