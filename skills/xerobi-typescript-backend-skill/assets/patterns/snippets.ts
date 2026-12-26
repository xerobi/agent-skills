import { and, asc, eq, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { integer, pgTable, text } from 'drizzle-orm/pg-core'
import { Hono } from 'hono'

export const docs = pgTable('docs', {
  id: text('id').primaryKey(),
  body: text('body').notNull(),
  version: integer('version').notNull().default(1),
})

/** Optimistic lock: false means someone else saved first (answer 409). */
export async function saveDoc(db: NodePgDatabase, id: string, body: string, version: number) {
  const rows = await db
    .update(docs)
    .set({ body, version: sql`${docs.version} + 1` })
    .where(and(eq(docs.id, id), eq(docs.version, version)))
    .returning({ version: docs.version })
  return rows.length === 1
}

export const jobs = pgTable('jobs', {
  id: text('id').primaryKey(),
  status: text('status').notNull(),
})

/** Queue claim: each worker gets a different row, nobody waits. */
export function claimJob(db: NodePgDatabase) {
  return db.transaction(async (tx) => {
    const [job] = await tx
      .select()
      .from(jobs)
      .where(eq(jobs.status, 'queued'))
      .orderBy(asc(jobs.id))
      .limit(1)
      .for('update', { skipLocked: true })
    if (!job) return null
    await tx.update(jobs).set({ status: 'running' }).where(eq(jobs.id, job.id))
    return job
  })
}

/** Serializable transactions can abort; rerun the whole function. */
export async function serializable<T>(
  db: NodePgDatabase,
  work: (tx: Parameters<Parameters<NodePgDatabase['transaction']>[0]>[0]) => Promise<T>,
  attempts = 3,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.transaction(work, { isolationLevel: 'serializable' })
    } catch (error) {
      const code = (error as { cause?: { code?: string }; code?: string }).cause?.code
        ?? (error as { code?: string }).code
      // 40001 serialization_failure, 40P01 deadlock_detected
      if (attempt >= attempts || (code !== '40001' && code !== '40P01')) throw error
    }
  }
}

/** Webhook: verify the raw bytes before parsing. crypto.subtle.verify is constant time. */
export async function verifySignature(secret: string, timestamp: string, raw: string, hex: string) {
  const age = Math.abs(Date.now() / 1000 - Number(timestamp))
  if (!Number.isFinite(age) || age > 300 || !/^[0-9a-f]{64}$/.test(hex)) return false
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'],
  )
  const signature = Uint8Array.from(hex.match(/../g) ?? [], (b) => Number.parseInt(b, 16))
  return crypto.subtle.verify('HMAC', key, signature, enc.encode(`${timestamp}.${raw}`))
}

export const limited = new Hono<{
  Bindings: { RATE_LIMITER: RateLimit }
  Variables: { userId: string }
}>().use(async (c, next) => {
  const { success } = await c.env.RATE_LIMITER.limit({ key: c.get('userId') })
  if (!success) return c.json({ error: { code: 'rate_limited' } }, 429)
  await next()
})
