# Failure handling: timeouts, breaker, queues, rollback, scaling

## Timeouts

- Request: `hono/timeout` answers 504. It does **not** stop the running code, so a timed
  out write may still commit. Clients retry with the same `Idempotency-Key`.
- Outbound call: pass the `signal` from `dependency()` to `fetch`, or use
  `AbortSignal.timeout`. No call without a timeout.
- Postgres: `connectionTimeoutMillis` and `query_timeout`.

## Circuit breaker

`libs/resilience.ts` wraps [`cockatiel`](https://github.com/connor4312/cockatiel). Make one
policy per dependency at module scope, so one broken service does not block the others.

```ts
const payments = dependency({ timeoutMs: 5000 })
await payments((signal) => fetch(url, { signal }))
```

- Breaker state is per isolate. That is enough to stop hammering a dead service; a
  breaker shared by all locations would need a Durable Object.
- Retry only repeatable calls, with backoff. For payments send the provider an
  idempotency key.
- Degrade where possible: cache down reads the database, webhook down is logged, an open
  breaker returns 503. Optional work never fails the main request.

## Queues for slow work

Anything slow or external (image conversion, email, export, webhooks) goes to a queue;
the request answers 202.

- Delivery is **at least once**: the consumer must be idempotent.
- `ack` or `retry` each message; set `max_retries` and a dead letter queue, and watch it.
- Send ids, not large bodies (128 KB message limit). Put files in R2.
- "Commit to the database, then send" can lose the message if the send fails. When that
  matters (payments, orders), write an **outbox** row in the same transaction and have a
  Cron Trigger publish unsent rows.

Create both queues before deploy:
`cf queues create --queue-name orders-jobs`, and again for `orders-jobs-dlq`.

## Automatic rollback

Two different things:

**Data:** a D1 `batch()` or a Postgres transaction commits all or nothing. External calls
cannot be rolled back; use idempotency and an outbox.

**Deployments:** Workers has no built-in health-based rollback. `scripts/deploy.mjs`
records the live version, deploys, calls `HEALTH_URL`, and runs `cf workers deployments create` with the previous version on
any failure or a p95 above `P95_BUDGET_MS`.

```sh
HEALTH_URL=https://api.example.com/health/ready npm run deploy   # first time: FIRST_DEPLOY=true
```

Set `WORKER_NAME` to the Worker's name, and run it through the package manager so the
project's `cf` is on PATH. It is a smoke check right after deploy, not ongoing monitoring: keep alerts on error rate
and p95. A rollback restores code and config only, **not migrations or data**, so use
expand then contract: add, deploy code that works with both, remove later. For riskier
releases use
[gradual deployments](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/gradual-deployments/).

## Stateless and horizontally scalable

Any request can reach any instance, anywhere.

- State lives in D1, Postgres, R2, KV, Queues or Durable Objects, never in module
  variables or local files.
- Module scope may hold only what is safe to lose (breaker state, compiled schemas).
- Sessions are verifiable by every instance; rate limits use the platform binding.
- No "sticky" sessions, no in-process cron or job timers.
- The database is the limit: D1 has one writer per database. Use read replication with
  the Sessions API, or partition, before it becomes hot.
- To run on other servers later, keep Cloudflare bindings behind interfaces (the stores
  already are) so only the adapters change.
