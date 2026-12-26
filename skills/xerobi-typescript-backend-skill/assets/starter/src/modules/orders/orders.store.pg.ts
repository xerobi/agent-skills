import { and, eq, gte, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

import { idgen } from '@xerobi/idgen'

import { orders, products } from '../../database/schema.pg'
import { outOfStock, productNotFound } from '../../libs/errors'
import type { Order } from '../../types'
import { errorChain } from '../../utils'
import type { OrderStore } from './orders.store'

export function pgOrderStore(db: NodePgDatabase): OrderStore {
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
          if (updated.length === 0) throw outOfStock()

          return { order, replayed: false }
        })
      } catch (error) {
        // 23503 = foreign_key_violation
        if (errorChain(error).includes('23503'))
          throw productNotFound()
        throw error
      }
    },
  }
}
