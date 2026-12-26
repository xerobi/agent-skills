import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'

import { products } from '../../database/schema.d1'
import { productNotFound } from '../../libs/errors'
import type { ProductStore } from './products.store'

export function d1ProductStore(binding: D1Database): ProductStore {
  const db = drizzle(binding)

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
