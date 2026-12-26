import { and, desc, eq, lt, or, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'

import { idgen } from '@xerobi/idgen'

import { orders, products } from '../../database/schema.d1'
import { outOfStock, productNotFound } from '../../libs/errors'
import type { NewOrder, Order } from '../../types'
import { errorChain, toPage } from '../../utils'
import type { OrderStore } from './orders.store'

export function d1OrderStore(binding: D1Database): OrderStore {
  const db = drizzle(binding)

  const findByKey = (input: NewOrder) =>
    db
      .select()
      .from(orders)
      .where(and(eq(orders.userId, input.userId), eq(orders.idempotencyKey, input.idempotencyKey)))
      .get()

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
          throw outOfStock()
        if (chain.includes('FOREIGN KEY constraint failed'))
          throw productNotFound()
        throw error
      }
    },
  }
}
