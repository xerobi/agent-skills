import { and, desc, eq, lt, or, gte, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

import { idgen } from '@xerobi/idgen'

import { orders, products } from '../../database/schema.pg'
import { outOfStock, productNotFound } from '../../libs/errors'
import type { Order } from '../../types'
import { errorChain, toPage } from '../../utils'
import type { OrderStore } from './orders.store'

export function pgOrderStore(db: NodePgDatabase): OrderStore {
  return {
    async list(userId, { cursor, limit }) {
      const [ms, id] = cursor?.split('~') ?? []
      const at = ms ? new Date(Number(ms)) : undefined
      const rows = await db
        .select({
          id: orders.id,
          productId: orders.productId,
          productName: products.name,
          quantity: orders.quantity,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .innerJoin(products, eq(products.id, orders.productId))
        .where(
          and(
            eq(orders.userId, userId),
            at && id
              ? or(lt(orders.createdAt, at), and(eq(orders.createdAt, at), lt(orders.id, id)))
              : undefined,
          ),
        )
        .orderBy(desc(orders.createdAt), desc(orders.id))
        .limit(limit + 1)
      return toPage(rows, limit, (o) => `${o.createdAt.getTime()}~${o.id}`)
    },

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
