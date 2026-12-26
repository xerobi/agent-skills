import { and, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'

import { idgen } from '@xerobi/idgen'

import { AppError, errorChain } from '../errors'
import type { NewOrder, Order, OrderStore } from '../orders'
import { orders, products } from './schema.d1'

export function d1Store(binding: D1Database): OrderStore {
  const db = drizzle(binding)

  const findByKey = (input: NewOrder) =>
    db
      .select()
      .from(orders)
      .where(and(eq(orders.userId, input.userId), eq(orders.idempotencyKey, input.idempotencyKey)))
      .get()

  return {
    async place(input) {
      const order: Order = { ...input, id: idgen.generate('order'), createdAt: new Date() }
      try {
        // One D1 batch is one transaction. The CHECK, UNIQUE and foreign key
        // constraints abort the whole batch, so no read-then-write is needed.
        await db.batch([
          db.insert(orders).values(order),
          db
            .update(products)
            .set({ stock: sql`${products.stock} - ${input.quantity}` })
            .where(eq(products.id, input.productId)),
        ])
        return { order, replayed: false }
      } catch (error) {
        const existing = await findByKey(input)
        if (existing) return { order: existing, replayed: true }
        const chain = errorChain(error)
        if (chain.includes('CHECK constraint failed'))
          throw new AppError(409, 'out_of_stock', 'Not enough stock')
        if (chain.includes('FOREIGN KEY constraint failed'))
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
