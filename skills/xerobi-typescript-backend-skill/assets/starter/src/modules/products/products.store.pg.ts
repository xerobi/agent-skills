import { and, asc, eq, gt, lt, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

import { products, stockAdjustments } from '../../database/schema.pg'
import { keyReused, productNotFound } from '../../libs/errors'
import { toPage } from '../../utils'
import type { ProductStore } from './products.store'

// The only shape that leaves this file: `id` is the public id.
const columns = {
  id: products.publicId,
  name: products.name,
  stock: products.stock,
  imageKey: products.imageKey,
  imageWidth: products.imageWidth,
  imageHeight: products.imageHeight,
  placeholder: products.placeholder,
  imageVersion: products.imageVersion,
}

export function pgProductStore(db: NodePgDatabase): ProductStore {
  return {
    async find(publicId) {
      const [row] = await db.select(columns).from(products).where(eq(products.publicId, publicId))
      return row
    },

    async search({ q, cursor, limit }) {
      // Bound value, no wildcards to escape. Add pg_trgm when the table is large.
      const rows = await db
        .select(columns)
        .from(products)
        .where(
          and(
            q ? sql`strpos(lower(${products.name}), lower(${q})) > 0` : undefined,
            // The cursor is a public id; the database finds the position.
            cursor
              ? gt(
                  products.id,
                  db.select({ id: products.id }).from(products).where(eq(products.publicId, cursor)),
                )
              : undefined,
          ),
        )
        .orderBy(asc(products.id))
        .limit(limit + 1)
      return toPage(rows, limit, (p) => p.id)
    },

    async restock({ productId, quantity, userId, idempotencyKey }) {
      return db.transaction(async (tx) => {
        const [target] = await tx
          .select({ id: products.id })
          .from(products)
          .where(eq(products.publicId, productId))
        if (!target) throw productNotFound()

        const inserted = await tx
          .insert(stockAdjustments)
          .values({ userId, idempotencyKey, productId: target.id, quantity, createdAt: new Date() })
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
          if (existing?.productId !== target.id || existing.quantity !== quantity) throw keyReused()
          const [current] = await tx.select(columns).from(products).where(eq(products.id, target.id))
          if (!current) throw productNotFound()
          return { stock: current.stock, replayed: true }
        }

        const [row] = await tx
          .update(products)
          .set({ stock: sql`${products.stock} + ${quantity}` })
          .where(eq(products.id, target.id))
          .returning({ stock: products.stock })
        if (!row) throw productNotFound()
        return { stock: row.stock, replayed: false }
      })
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
        .where(and(eq(products.publicId, productId), lt(products.imageVersion, version)))
    },
  }
}
