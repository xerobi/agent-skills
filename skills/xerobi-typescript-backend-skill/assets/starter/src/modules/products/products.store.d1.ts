import { and, asc, eq, gt, lt, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'

import { products, stockAdjustments } from '../../database/schema.d1'
import { keyReused, productNotFound } from '../../libs/errors'
import { errorChain, toPage } from '../../utils'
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

export function d1ProductStore(binding: D1Database): ProductStore {
  const db = drizzle(binding)

  const find = (publicId: string) =>
    db.select(columns).from(products).where(eq(products.publicId, publicId)).get()

  return {
    find,

    async search({ q, cursor, limit }) {
      // `instr` takes the term as a bound value: no wildcards to escape. It scans,
      // so move to FTS5 when the table is large.
      const rows = await db
        .select(columns)
        .from(products)
        .where(
          and(
            q ? sql`instr(lower(${products.name}), lower(${q})) > 0` : undefined,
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
      // Ids never change, so resolving the public id before the batch is safe.
      const target = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.publicId, productId))
        .get()
      if (!target) throw productNotFound()

      let replayed = false
      try {
        await db.batch([
          db
            .insert(stockAdjustments)
            .values({ userId, idempotencyKey, productId: target.id, quantity, createdAt: new Date() }),
          db
            .update(products)
            .set({ stock: sql`${products.stock} + ${quantity}` })
            .where(eq(products.id, target.id)),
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
        if (!existing) throw new Error(errorChain(error), { cause: error })
        if (existing.productId !== target.id || existing.quantity !== quantity) throw keyReused()
        replayed = true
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
        .where(and(eq(products.publicId, productId), lt(products.imageVersion, version)))
    },
  }
}
