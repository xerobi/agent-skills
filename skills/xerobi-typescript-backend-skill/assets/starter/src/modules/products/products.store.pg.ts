import { eq, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

import { products } from '../../database/schema.pg'
import { productNotFound } from '../../libs/errors'
import type { ProductStore } from './products.store'

export function pgProductStore(db: NodePgDatabase): ProductStore {
  return {
    // Not idempotent: a retried call adds twice. Give it a key if callers retry.
    async restock(productId, quantity) {
      const [row] = await db
        .update(products)
        .set({ stock: sql`${products.stock} + ${quantity}` })
        .where(eq(products.id, productId))
        .returning({ stock: products.stock })
      if (!row) throw productNotFound()
      return row.stock
    },
  }
}
