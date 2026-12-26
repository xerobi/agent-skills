import { and, eq, gte, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

import { idgen } from '@xerobi/idgen'

import { AppError, errorChain } from '../errors'
import type { Order, OrderStore } from '../orders'
import { orders, products } from './schema.pg'

export function pgStore(db: NodePgDatabase): OrderStore {
  return {
    async place(input) {
      const order: Order = { ...input, id: idgen.generate('order'), createdAt: new Date() }
      try {
        return await db.transaction(async (tx) => {
          // A concurrent insert of the same key waits here until the first commits.
          const inserted = await tx
            .insert(orders)
            .values(order)
            .onConflictDoNothing({ target: [orders.userId, orders.idempotencyKey] })
            .returning({ id: orders.id })

          if (inserted.length === 0) {
            const [existing] = await tx
              .select()
              .from(orders)
              .where(
                and(
                  eq(orders.userId, input.userId),
                  eq(orders.idempotencyKey, input.idempotencyKey),
                ),
              )
            if (!existing) throw new Error('idempotency conflict without a row')
            return { order: existing, replayed: true }
          }

          // Check and decrement in one statement: the row lock makes it safe.
          const updated = await tx
            .update(products)
            .set({ stock: sql`${products.stock} - ${input.quantity}` })
            .where(and(eq(products.id, input.productId), gte(products.stock, input.quantity)))
            .returning({ id: products.id })
          if (updated.length === 0) throw new AppError(409, 'out_of_stock', 'Not enough stock')

          return { order, replayed: false }
        })
      } catch (error) {
        // 23503 = foreign_key_violation
        if (errorChain(error).includes('23503'))
          throw new AppError(404, 'product_not_found', 'Product not found')
        throw error
      }
    },

    // Not idempotent: a retried call adds twice. Give it a key if callers retry.
    async restock(productId, quantity) {
      const [row] = await db
        .update(products)
        .set({ stock: sql`${products.stock} + ${quantity}` })
        .where(eq(products.id, productId))
        .returning({ stock: products.stock })
      if (!row) throw new AppError(404, 'product_not_found', 'Product not found')
      return row.stock
    },
  }
}
