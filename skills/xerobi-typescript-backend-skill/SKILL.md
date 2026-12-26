---
name: xerobi-typescript-backend-skill
description: Build and review Xerobi TypeScript backends on Hono and Cloudflare Workers with Zod, @hono/zod-openapi, @hono/zod-validator, Scalar, @xerobi/idgen, Drizzle ORM, D1 or Postgres, and Vitest, using the cf CLI and cloudflare.config.ts. Covers Wrangler-to-cf migration, security, RBAC, race conditions, idempotency, caching, images, queues, rate limiting, observability, rollback and dependency hygiene. Use whenever the user creates, extends, debugs, upgrades or reviews an API, Worker, route, schema, migration or backend test, or adds or updates an npm package, even if they do not name the stack.
license: MIT
metadata:
  author: xerobi-labs
  version: "1.3.0"
---

# Xerobi TypeScript Backend

Production backends on one stack, built in one complete pass: routes, validation,
OpenAPI, data layer, security controls, operations and tests together.

## Stack

| Job | Package | Reference |
| --- | --- | --- |
| HTTP framework | `hono` (5.x) | [hono.md](references/hono.md) |
| Schemas | `zod` (4.x) | [zod.md](references/zod.md) |
| Documented routes | `@hono/zod-openapi` | [hono-zod-openapi.md](references/hono-zod-openapi.md) |
| Validation on undocumented routes | `@hono/zod-validator` | [hono-zod-validator.md](references/hono-zod-validator.md) |
| API docs UI | `@scalar/hono-api-reference` | [scalar.md](references/scalar.md) |
| IDs and OTPs | `@xerobi/idgen` | [xerobi-idgen.md](references/xerobi-idgen.md) |
| ORM and migrations | `drizzle-orm`, `drizzle-kit` | [drizzle-orm.md](references/drizzle-orm.md) |
| Database | D1 or Postgres | [d1.md](references/d1.md), [postgres.md](references/postgres.md) |
| Tests | `vitest` | [testing.md](references/testing.md) |
| CLI, config, dev and deploy | `cf`, `cloudflare.config.ts`, `@cloudflare/vite-plugin` | [cf-cli.md](references/cf-cli.md) |
| Timeouts and circuit breaker | `cockatiel` | [resilience.md](references/resilience.md) |

Read only the references the task touches. For any task that writes data, also read
[concurrency.md](references/concurrency.md). For anything reachable over a network,
read [security.md](references/security.md). Before adding or upgrading a package,
read [dependencies.md](references/dependencies.md).

## Topics

| When the task involves | Read |
| --- | --- |
| How to plan and deliver work | [workflow.md](references/workflow.md) |
| Tables, ids, columns | [database-design.md](references/database-design.md) |
| Indexes, query plans | [indexing.md](references/indexing.md) |
| Endpoints and their documentation | [api-docs.md](references/api-docs.md) |
| Caching | [caching.md](references/caching.md) |
| Uploads, photos, image display | [images.md](references/images.md) |
| Lists, search, N+1, compression, latency | [performance.md](references/performance.md) |
| Login, cookies, roles | [auth.md](references/auth.md) |
| Rate limits, SQL injection, webhooks | [security.md](references/security.md) |
| Timeouts, queues, idempotency, rollback, scaling | [resilience.md](references/resilience.md) |
| Cloudflare commands, config, Wrangler migration | [cf-cli.md](references/cf-cli.md) |
| Logs and tracing | [observability.md](references/observability.md) |

## Workflow

**Contract first, then batches.** For anything beyond a question or a tiny edit, follow
[workflow.md](references/workflow.md): write what you will build in `contracts/`, work one
batch at a time, and after each batch verify, mark done and remaining, and report.

1. **Inspect the project.** Read `package.json`, `cloudflare.config.ts` or the Wrangler
   file, the schema, existing routes and any open contract. Follow what is there: a
   Wrangler project stays on Wrangler unless the user asks to migrate it.
2. **Write the contract** from `assets/agent/contract-template.md`.
3. **Check versions.** Run `node <this-skill>/scripts/check-deps.mjs <project-dir>`.
   These libraries move fast, so memory of an API is a lead to verify, not a fact:
   check the installed package's types or its official docs.
4. **New project:** ask single backend or monorepo if unclear, then follow
   [project-setup.md](references/project-setup.md).
5. **Build each batch as a whole slice:** schema, migration, store, route, docs, tests.
   Do not leave a "v1 now, harden later" version.
6. **Verify:** type-check, run the tests, and exercise at least one concurrent case
   for every write that guards a limited resource.
7. **Deliver:** update the contract; report what changed, what is left and what is unverified.

## Structure

[structure.md](references/structure.md) has both layouts. Single backend: `src/` with
`config`, `constants`, `database`, `libs`, `middleware`, `modules`, `types`, `utils` and
`index.ts`. Monorepo: `types`, `constants`, `utils` and `validators` are separate packages.

## Database choice

- **D1**: Worker-native, SQLite semantics, one writer per database. Default for small
  and medium services.
- **Postgres via Hyperdrive**: interactive transactions, row locks, larger data,
  heavier write concurrency, or an existing Postgres.

Use what the project has. For a new one, ask if the workload does not make it clear.
Keep database code behind an interface (`OrderStore` in the starter), because the two
need different concurrency techniques, not just a different driver.

## Non-negotiable rules

Each one prevents a failure that tests of the happy path never show.

1. **No read-then-write on shared state.** Put the condition in the write, or lock, or
   use a constraint. Two requests can both pass the read.
2. **Retriable creates and payments take an `Idempotency-Key`**, unique per caller.
3. **Scope every query by the authenticated owner.** An unguessable ID is not access control.
4. **Validate at the boundary** with `z.strictObject` for bodies, so unknown fields
   such as `role` or `price` are rejected, not silently dropped.
5. **Never build SQL from strings** with user input, including column or table names.
6. **No request data in module scope.** Isolates serve many requests.
7. **Secrets live in bindings**, never in source, `vars`, logs or error responses.
8. **Errors leave with a stable code and a request ID**, never a stack or SQL text.
9. **Every async call is awaited or passed to `waitUntil`.**
10. **Ask before destructive operations**: dropping or rewriting data, applying
    migrations to a remote database, deploying. `cf` targets the live account unless a
    command says `--local`.

## Always

- **Two ids:** `id` is a UUID v7 primary key that never leaves the backend; `public_id` is
  a UUID v4 and the only id clients see.
- **Indexes ship with queries**, checked with `EXPLAIN`.
- **Every route is fully documented** in OpenAPI.

## Production rules

Apply these to every service unless the user says otherwise. The starter has working code
for each, except client-side lazy loading and debouncing, which are snippets.

| Area | Rule |
| --- | --- |
| Cache | KV cache-aside with TTL, public or keyed by user, never the source of truth |
| Compression | Brotli at the Cloudflare edge; no compression code in the Worker |
| Images | Stored as WebP, resized by Cloudflare at listed widths only |
| Image UI | Lazy load with width, height and placeholder: no layout shift |
| Queries | No N+1; paginate with a cursor; index what you filter and sort |
| Search | Debounced and cancellable on the client; bounded and rate limited on the server |
| Rate limit | Cloudflare native binding, never KV counters |
| Cookies | `__Host-`, `HttpOnly`, `Secure`, `SameSite`, signed, origin check on writes |
| Access | RBAC by permission, plus ownership in the query |
| SQL | Bound parameters only |
| Rollback | Transactions for data; health-checked deploy that rolls back code |
| Latency | A p95 budget per route, measured from logs |
| Timeouts | On every request and outbound call |
| Failure | Circuit breaker per dependency; optional work fails softly |
| Slow work | Queue, idempotent consumer, dead letter queue |
| Retries | `Idempotency-Key` on writes that add or create |
| Telemetry | Structured JSON logs and OpenTelemetry traces |
| Scaling | Stateless: any instance serves any request |

## Adding other packages

The stack is a default, not a limit. Add a package when it removes real work: prefer a
maintained library over a custom implementation, and a platform feature (Web Crypto,
bindings) over a package. It must pass the checks in
[dependencies.md](references/dependencies.md). Tell the user what you added and why.

## Security review

For an audit, pen test or review of a diff, use the `xerobi-security-audit` skill if it
is installed. [security.md](references/security.md) is the build-time checklist, not an audit.
