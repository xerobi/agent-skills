# Database indexing

Docs: <https://developers.cloudflare.com/d1/best-practices/use-indexes/> ·
<https://www.postgresql.org/docs/current/indexes.html>

An index is part of the feature. Ship it in the same migration as the query that needs it.

## What to index

| Case | Index | Starter example |
| --- | --- | --- |
| Public id lookup | unique on `public_id` | `products_public_id` |
| Foreign key | on the referencing column (not automatic in SQLite or Postgres) | `orders_product` |
| Business uniqueness | unique composite | `orders_user_idempotency` |
| Filter then sort | composite: equality columns, then the sort column | `orders_user_id` on `(user_id, id)` |
| Few rows of a status | partial index | `WHERE status = 'queued'` |
| Case-insensitive match | expression index | `lower(email)` |

```ts
(t) => [
  uniqueIndex('users_email').on(sql`lower(${t.email})`),
  index('jobs_queued').on(t.createdAt).where(sql`${t.status} = 'queued'`),
  index('orders_tenant_status_id').on(t.tenantId, t.status, t.id),
]
```

## Composite order

1. Columns compared with `=`.
2. Then the column used for range or `ORDER BY`.

`(user_id, id)` serves `WHERE user_id = ? ORDER BY id DESC`. It also serves `user_id`
alone, so a separate `user_id` index is waste. It does not serve `id` alone.

## What an index does not fix

- A function on the column (`lower(name) = ?`) without a matching expression index.
- Leading-wildcard or substring search: use D1 FTS5, or Postgres `pg_trgm` with a GIN
  index. The starter's substring search scans on purpose; replace it for large tables.
- `OFFSET` paging: rows are still read and thrown away. Use a cursor.
- A column with very few values on its own, such as a boolean.

## Cost

Each index slows writes and uses space, and on D1 index updates count as rows written.
Do not index "just in case", and drop duplicates and unused ones
(`pg_stat_user_indexes`).

## Verify every hot query

```sh
cf d1 raw <database-id> --local --sql "EXPLAIN QUERY PLAN SELECT ..."
```

Good: `SEARCH ... USING INDEX name`. Bad: `SCAN table`, `USE TEMP B-TREE FOR ORDER BY`.

```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT ...;   -- runs the query: use a disposable database for writes
```

On a tiny table Postgres prefers a sequential scan. To check that an index is usable, run
`SET enable_seqscan = off` in a test session, and compare against literal values: a
volatile function in the condition always scans.

On D1, run `PRAGMA optimize` after creating indexes. On Postgres, build indexes on a busy
table with `CREATE INDEX CONCURRENTLY`, outside a transaction, in its own migration.
