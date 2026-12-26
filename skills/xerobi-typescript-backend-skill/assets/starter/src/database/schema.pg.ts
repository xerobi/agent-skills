import { uuidgen } from '@xerobi/idgen'
import { sql } from 'drizzle-orm'
import { bigint, check, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

// Two ids per exposed table:
//   id        UUID v7, primary and foreign keys, time ordered, never leaves the backend
//   publicId  UUID v4, the only id in URLs, responses, events and logs seen by users
const ids = () => ({
  id: uuid('id')
    .primaryKey()
    .$defaultFn(() => uuidgen.v7()),
  publicId: uuid('public_id')
    .notNull()
    .$defaultFn(() => uuidgen.v4()),
})

export const products = pgTable(
  'products',
  {
    ...ids(),
    name: text('name').notNull(),
    stock: integer('stock').notNull(),
    imageKey: text('image_key'),
    imageWidth: integer('image_width'),
    imageHeight: integer('image_height'),
    placeholder: text('placeholder'),
    imageVersion: bigint('image_version', { mode: 'number' }).notNull().default(0),
  },
  (t) => [
    uniqueIndex('products_public_id').on(t.publicId),
    check('products_stock_non_negative', sql`${t.stock} >= 0`),
  ],
)

export const orders = pgTable(
  'orders',
  {
    ...ids(),
    // From the auth system. With your own users table, store its internal id here.
    userId: text('user_id').notNull(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    quantity: integer('quantity').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('orders_public_id').on(t.publicId),
    uniqueIndex('orders_user_idempotency').on(t.userId, t.idempotencyKey),
    // "My orders, newest first": v7 ids are already in time order.
    index('orders_user_id').on(t.userId, t.id),
    // Foreign keys are not indexed automatically.
    index('orders_product').on(t.productId),
  ],
)

// Internal ledger, never exposed, so the natural key is the primary key.
export const stockAdjustments = pgTable(
  'stock_adjustments',
  {
    userId: text('user_id').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    quantity: integer('quantity').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.idempotencyKey] }),
    index('stock_adjustments_product').on(t.productId),
  ],
)
