import { uuidgen } from '@xerobi/idgen'
import { and, desc, eq, gte, lt, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

import { orders, products } from '../../database/schema.pg'
import { outOfStock, productNotFound } from '../../libs/errors'
import type { Order } from '../../types'
import { toPage } from '../../utils'
import type { OrderStore } from './orders.store'

const saved = {
  id: orders.publicId,
  productId: products.publicId,
  quantity: orders.quantity,
  userId: orders.userId,
  idempotencyKey: orders.idempotencyKey,
  createdAt: orders.createdAt,
}

export function pgOrderStore(db: NodePgDatabase): OrderStore {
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
      const order: Order = { ...input, id: uuidgen.v4(), createdAt: new Date() }
      return db.transaction(async (tx) => {
        const [product] = await tx
          .select({ id: products.id })
          .from(products)
          .where(eq(products.publicId, input.productId))
        if (!product) throw productNotFound()

        // A concurrent insert of the same key waits here until the first commits.
        const inserted = await tx
          .insert(orders)
          .values({
            publicId: order.id,
            productId: product.id,
            userId: order.userId,
            quantity: order.quantity,
            idempotencyKey: order.idempotencyKey,
            createdAt: order.createdAt,
          })
          .onConflictDoNothing({ target: [orders.userId, orders.idempotencyKey] })
          .returning({ id: orders.publicId })

        if (inserted.length === 0) {
          const [existing] = await tx
            .select(saved)
            .from(orders)
            .innerJoin(products, eq(products.id, orders.productId))
            .where(
              and(eq(orders.userId, input.userId), eq(orders.idempotencyKey, input.idempotencyKey)),
            )
          if (!existing) throw new Error('idempotency conflict without a row')
          return { order: existing, replayed: true }
        }

        // Check and decrement in one statement: the row lock makes it safe.
        const updated = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${input.quantity}` })
          .where(and(eq(products.id, product.id), gte(products.stock, input.quantity)))
          .returning({ id: products.publicId })
        if (updated.length === 0) throw outOfStock()

        return { order, replayed: false }
      })
    },
  }
}
