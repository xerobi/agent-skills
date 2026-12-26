import { uuidgen } from '@xerobi/idgen'
import { and, desc, eq, lt, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'

import { orders, products } from '../../database/schema.d1'
import { outOfStock, productNotFound } from '../../libs/errors'
import type { Order } from '../../types'
import { errorChain, toPage } from '../../utils'
import type { OrderStore } from './orders.store'

const saved = {
  id: orders.publicId,
  productId: products.publicId,
  quantity: orders.quantity,
  userId: orders.userId,
  idempotencyKey: orders.idempotencyKey,
  createdAt: orders.createdAt,
}

export function d1OrderStore(binding: D1Database): OrderStore {
  const db = drizzle(binding)

  return {
    async list(userId, { cursor, limit }) {
      const rows = await db
        .select({
          id: orders.publicId,
          productId: products.publicId,
          productName: products.name,
          quantity: orders.quantity,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .innerJoin(products, eq(products.id, orders.productId))
        .where(
          and(
            eq(orders.userId, userId),
            // Scoped to the caller, so another user's order id is not a usable cursor.
            cursor
              ? lt(
                  orders.id,
                  db
                    .select({ id: orders.id })
                    .from(orders)
                    .where(and(eq(orders.publicId, cursor), eq(orders.userId, userId))),
                )
              : undefined,
          ),
        )
        .orderBy(desc(orders.id))
        .limit(limit + 1)
      return toPage(rows, limit, (o) => o.id)
    },

    async place(input) {
      const product = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.publicId, input.productId))
        .get()
      if (!product) throw productNotFound()

      const order: Order = { ...input, id: uuidgen.v4(), createdAt: new Date() }
      try {
        // One D1 batch is one transaction. The CHECK, UNIQUE and foreign key
        // constraints abort the whole batch, so stock needs no read-then-write.
        await db.batch([
          db.insert(orders).values({
            publicId: order.id,
            productId: product.id,
            userId: order.userId,
            quantity: order.quantity,
            idempotencyKey: order.idempotencyKey,
            createdAt: order.createdAt,
          }),
          db
            .update(products)
            .set({ stock: sql`${products.stock} - ${input.quantity}` })
            .where(eq(products.id, product.id)),
        ])
        return { order, replayed: false }
      } catch (error) {
        const existing = await db
          .select(saved)
          .from(orders)
          .innerJoin(products, eq(products.id, orders.productId))
          .where(
            and(eq(orders.userId, input.userId), eq(orders.idempotencyKey, input.idempotencyKey)),
          )
          .get()
        if (existing) return { order: existing, replayed: true }
        if (errorChain(error).includes('CHECK constraint failed')) throw outOfStock()
        throw error
      }
    },
  }
}
