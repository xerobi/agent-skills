# Vitest

Docs: <https://developers.cloudflare.com/workers/testing/vitest-integration/>

Two configs, because the runtimes differ.

| Target | Config | Runs in |
| --- | --- | --- |
| Worker plus D1 | `vitest.config.ts` with `cloudflareTest({ config: true })` from `@cloudflare/vitest-plugin` | the Workers runtime |
| Postgres store | `vitest.config.ts` (Node environment) | Node, against a disposable Postgres |

- `@cloudflare/vitest-pool-workers` is deprecated.
- Import `env` and `exports` from `cloudflare:workers`; `env` and `SELF` from
  `cloudflare:test` are deprecated. `applyD1Migrations` stays in `cloudflare:test`.
- `readD1Migrations` runs in the config, and migrations are applied in `beforeAll`.
- The Postgres suite tests the store, not the Worker entry. Smoke-test that with
  `cf dev` and `dev.connectionString` on the Hyperdrive binding.

## Cover for every write route

Success, validation failure, unknown field, missing and wrong auth, another owner's
object, not found, conflict, replay, and concurrency. Assert database state, not only
status codes.

Also: wrong role (403), cross-site cookie write, rate limit (429), search with quote and
wildcard input, pagination without gaps, queue message delivered twice, and an open
circuit breaker. `test/features.d1.test.ts` has each. Call the queue consumer with
`createMessageBatch` and `getQueueResult` from `cloudflare:test`.

`test/docs.d1.test.ts` fails on an undocumented route, parameter or field, and
`features.d1.test.ts` fails if an internal id reaches a response.
