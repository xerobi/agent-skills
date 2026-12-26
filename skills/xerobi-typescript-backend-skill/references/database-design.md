# Database design: two ids per table

Code: `assets/starter/src/database/schema.{d1,pg}.ts`.

| Column | Value | Used for | Seen outside the backend |
| --- | --- | --- | --- |
| `id` | UUID v7 | primary key, foreign keys, joins, ordering | **never** |
| `public_id` | UUID v4, unique | URLs, request and response bodies, cursors, events, webhooks | yes |

```ts
const ids = () => ({
  id: text('id').primaryKey().$defaultFn(() => uuidgen.v7()),        // Postgres: uuid('id')
  publicId: text('public_id').notNull().$defaultFn(() => uuidgen.v4()),
})
// and in the table's index list
uniqueIndex('orders_public_id').on(t.publicId)
```

v7 is time ordered, so inserts stay at the end of the index and `ORDER BY id` means
creation order. That same timestamp is why it stays private. v4 is random and reveals
nothing.

## Rules

- **The store is the boundary.** It accepts public ids and returns objects whose `id` is
  the public id. Internal ids do not appear in types outside the store.
- Select explicit columns: `{ id: products.publicId, ... }`. Never return `select()` rows
  to a route.
- Foreign keys point to `id`, never to `public_id`. Resolve a public id once, then work
  with the internal one.
- Never put `id` in a response, URL, cursor, cookie, webhook, analytics event or
  client-visible error. Queues and logs carry the public id too.
- Keyset pagination: the cursor is a public id and a subquery finds the position.
- Validate incoming ids with `z.uuidv4()`, so an internal key is rejected.
- A public id is not permission: still filter by owner.
- With a users table, sessions and tokens carry the user's public id.
- Ledger and join tables that are never exposed may use a composite key with no
  `public_id`.
- Postgres uses the `uuid` type, D1 stores `text`. IDs are generated in the app, so both
  work the same.
- Add a test that no internal id appears in responses (`features.d1.test.ts`).

## Other columns

- Money is an integer in the smallest unit plus a currency code, never a float.
- Times are UTC: `timestamptz`, or integer milliseconds on D1.
- Constraints carry the invariants: `notNull`, `unique`, `references`, `check`.

## Existing tables with one id

Do not rewrite keys in place or unasked. Plan with the user: add `public_id`, backfill,
move clients to it, and only then change internal keys.
