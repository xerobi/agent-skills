# Race conditions and safe writes

Every Worker request can run beside another, in another isolate or location. Code that
reads, decides, then writes is wrong even when every test passes.

```ts
// WRONG: 20 requests can all read stock = 1
const p = await getProduct(id)
if (p.stock >= qty) await setStock(id, p.stock - qty)
```

## Pick a technique

| Situation | D1 | Postgres |
| --- | --- | --- |
| Counter, stock, balance | `CHECK` plus relative update in `batch()` | `SET n = n - q WHERE n >= q RETURNING` |
| Create once | `UNIQUE` index | `UNIQUE` plus `ON CONFLICT DO NOTHING` |
| Edit a record a user loaded | `version` column in `WHERE` | same |
| Decide from several rows | Durable Object | `SELECT ... FOR UPDATE`, or serializable with retry |
| Claim queued work | `UPDATE ... WHERE status = 'queued' RETURNING` | `FOR UPDATE SKIP LOCKED` |
| Coordinate across systems | Durable Object | advisory lock or Durable Object |

Tested examples: `assets/starter/src/modules/orders/orders.store.d1.ts`,
`orders.store.pg.ts` and `assets/patterns/snippets.ts`.

## Idempotency

- Unique on `(caller, key)`, inserted in the same transaction as the effect.
- A replay returns the original result. The same key with a different body is an error.
- Queue consumers and webhooks deliver more than once: dedupe by event ID.
- For external calls (payments), send the provider its own idempotency key. A database
  transaction cannot roll back an HTTP request: write an outbox row in the transaction
  and deliver it afterwards.

## Traps

- KV is eventually consistent. Never use it for counters, locks or uniqueness.
- A variable or `Map` in module scope is not a lock: other isolates cannot see it.
- A Durable Object is single-threaded, but `await` on external I/O lets other requests
  interleave.
- Check-then-insert for uniqueness races; let the constraint fail and handle it.
- Lock rows in one consistent order to avoid deadlocks, and retry `40001` and `40P01` by
  rerunning the whole transaction, which must have no outside side effects.
- Relative updates such as restock are not retry-safe without a key.

## Test it

Fire many requests at once with `Promise.all` and assert the invariant (never below
zero, exactly one created). Check that the test fails on the naive version at least once.
Local D1 cannot reproduce production timing, so the design must be right by construction.
