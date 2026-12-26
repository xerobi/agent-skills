import { and, asc, eq, gt, lt, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'

import { products, stockAdjustments } from '../../database/schema.d1'
import { keyReused, productNotFound } from '../../libs/errors'
import { errorChain, toPage } from '../../utils'
import type { ProductStore } from './products.store'

export function d1ProductStore(binding: D1Database): ProductStore {
  const db = drizzle(binding)

  const find = (id: string) => db.select().from(products).where(eq(products.id, id)).get()

  return {
    find,

    async search({ q, cursor, limit }) {
      // `instr` takes the term as a bound value: no wildcards to escape. It scans,
      // so move to FTS5 when the table is large.
      const rows = await db
        .select()
        .from(products)
        .where(
          and(
            q ? sql`instr(lower(${products.name}), lower(${q})) > 0` : undefined,
            cursor ? gt(products.id, cursor) : undefined,
          ),
        )
        .orderBy(asc(products.id))
        .limit(limit + 1)
      return toPage(rows, limit, (p) => p.id)
    },

    async restock({ productId, quantity, userId, idempotencyKey }) {
      let replayed = false
      try {
        await db.batch([
          db
            .insert(stockAdjustments)
            .values({ userId, idempotencyKey, productId, quantity, createdAt: new Date() }),
          db
            .update(products)
            .set({ stock: sql`${products.stock} + ${quantity}` })
            .where(eq(products.id, productId)),
        ])
      } catch (error) {
        const existing = await db
          .select()
          .from(stockAdjustments)
          .where(
            and(
              eq(stockAdjustments.userId, userId),
              eq(stockAdjustments.idempotencyKey, idempotencyKey),
            ),
          )
          .get()
        if (existing) {
          if (existing.productId !== productId || existing.quantity !== quantity) throw keyReused()
          replayed = true
        } else if (errorChain(error).includes('FOREIGN KEY constraint failed')) {
          throw productNotFound()
        } else {
          throw error
        }
      }
      const product = await find(productId)
      if (!product) throw productNotFound()
      return { stock: product.stock, replayed }
    },

    async setPhoto(productId, { key, width, height, placeholder, version }) {
      await db
        .update(products)
        .set({
          imageKey: key,
          imageWidth: width,
          imageHeight: height,
          placeholder,
          imageVersion: version,
        })
        .where(and(eq(products.id, productId), lt(products.imageVersion, version)))
    },
  }
}
