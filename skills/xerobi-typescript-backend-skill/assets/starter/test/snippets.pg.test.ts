import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { sql } from 'drizzle-orm'
import { afterAll, expect, it } from 'vitest'
import { claimJob, saveDoc, serializable, verifySignature } from '../src/patterns/snippets'

const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 10 })
const db = drizzle(pool)
afterAll(() => pool.end())

it('optimistic lock, job claim, serializable retry, signature', async () => {
  await pool.query(`DROP TABLE IF EXISTS docs, jobs, c;
    CREATE TABLE docs (id text primary key, body text not null, version int not null default 1);
    CREATE TABLE jobs (id text primary key, status text not null);
    CREATE TABLE c (n int); INSERT INTO c VALUES (0);
    INSERT INTO docs VALUES ('d','a',1); INSERT INTO jobs VALUES ('1','queued'),('2','queued')`)
  const saves = await Promise.all([saveDoc(db, 'd', 'x', 1), saveDoc(db, 'd', 'y', 1)])
  expect(saves.filter(Boolean)).toHaveLength(1)
  const claimed = (await Promise.all([claimJob(db), claimJob(db), claimJob(db)])).filter(Boolean)
  expect(new Set(claimed.map((j) => j!.id)).size).toBe(2)
  await Promise.all(Array.from({ length: 3 }, () => serializable(db, async (tx) => {
    const r = await tx.execute(sql`select n from c`)
    await tx.execute(sql`update c set n = ${(r.rows[0] as { n: number }).n + 1}`)
  }, 10)))
  expect((await pool.query('select n from c')).rows[0].n).toBe(3)
  const ts = String(Math.floor(Date.now() / 1000))
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('s'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const hex = Buffer.from(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${ts}.body`))).toString('hex')
  expect(await verifySignature('s', ts, 'body', hex)).toBe(true)
  expect(await verifySignature('s', ts, 'tampered', hex)).toBe(false)
})
