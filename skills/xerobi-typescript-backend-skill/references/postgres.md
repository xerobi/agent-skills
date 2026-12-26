# Postgres via Hyperdrive

Docs: <https://developers.cloudflare.com/hyperdrive/>

Use `pg` with `drizzle-orm/node-postgres`: Cloudflare recommends it, and its Drizzle
guide says the Postgres.js driver is not supported there over Hyperdrive. Requires
`nodejs_compat`. Working entry point: `assets/starter/src/index.pg.ts`.

- One `Client` per request, created inside the handler. Workers cannot share sockets
  across requests; Hyperdrive does the pooling.
- Outside Workers (Node), use one `Pool` per process with `max`, `statement_timeout` and
  `idle_in_transaction_session_timeout`.
- **Hyperdrive caches reads by default (60 s, plus 15 s stale) and writes do not purge
  it.** Auth, sessions, permissions, balances and reads after writes need a second,
  cache-disabled binding (`cf hyperdrive create --body` with `"caching": { "disabled": true }`; the body holds
  the database password, so keep it out of shell history and logs).
- Keep transactions short, with no network calls inside.
- `timestamptz`, not `timestamp`. `bigint` for money in minor units; `pg` returns `int8`
  as a string.
- TLS on the origin, and a database role with only the rights the app needs. Migrations
  use a different role.
- `CREATE INDEX CONCURRENTLY` on busy tables, outside a transaction.
