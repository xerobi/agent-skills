import { and, asc, eq, gt, lt, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

import { products, stockAdjustments } from '../../database/schema.pg'
import { keyReused, productNotFound } from '../../libs/errors'
import { errorChain, toPage } from '../../utils'
import type { ProductStore } from './products.store'

export function pgProductStore(db: NodePgDatabase): ProductStore {
  return {
    async find(id) {
      const [row] = await db.select().from(products).where(eq(products.id, id))
      return row
    },

    async search({ q, cursor, limit }) {
      // Bound value, no wildcards to escape. Add pg_trgm when the table is large.
      const rows = await db
        .select()
        .from(products)
        .where(
          and(
            q ? sql`strpos(lower(${products.name}), lower(${q})) > 0` : undefined,
            cursor ? gt(products.id, cursor) : undefined,
          ),
        )
        .orderBy(asc(products.id))
        .limit(limit + 1)
      return toPage(rows, limit, (p) => p.id)
    },

    async restock({ productId, quantity, userId, idempotencyKey }) {
      try {
        return await db.transaction(async (tx) => {
          const inserted = await tx
            .insert(stockAdjustments)
            .values({ userId, idempotencyKey, productId, quantity, createdAt: new Date() })
            .onConflictDoNothing()
            .returning({ productId: stockAdjustments.productId })

          if (inserted.length === 0) {
            const [existing] = await tx
              .select()
              .from(stockAdjustments)
              .where(
                and(
                  eq(stockAdjustments.userId, userId),
                  eq(stockAdjustments.idempotencyKey, idempotencyKey),
                ),
              )
            if (existing?.productId !== productId || existing.quantity !== quantity) {
              throw keyReused()
            }
            const [current] = await tx.select().from(products).where(eq(products.id, productId))
            if (!current) throw productNotFound()
            return { stock: current.stock, replayed: true }
          }

          const [row] = await tx
            .update(products)
            .set({ stock: sql`${products.stock} + ${quantity}` })
            .where(eq(products.id, productId))
            .returning({ stock: products.stock })
          if (!row) throw productNotFound()
          return { stock: row.stock, replayed: false }
        })
      } catch (error) {
        if (errorChain(error).includes('23503')) throw productNotFound()
        throw error
      }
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
