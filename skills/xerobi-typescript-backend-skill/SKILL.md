---
name: xerobi-typescript-backend-skill
description: Build and review Xerobi TypeScript backends on Hono and Cloudflare Workers with Zod, @hono/zod-openapi, @hono/zod-validator, Scalar, @xerobi/idgen, Drizzle ORM, D1 or Postgres, and Vitest. Covers security, race conditions, idempotency and dependency hygiene. Use whenever the user creates, extends, debugs, upgrades or reviews an API, Worker, route, schema, migration or backend test, or adds or updates an npm package, even if they do not name the stack.
license: MIT
metadata:
  author: xerobi-labs
  version: "1.0.0"
---

# Xerobi TypeScript Backend

Production backends on one stack, built in one complete pass: routes, validation,
OpenAPI, data layer, security controls and tests together.

## Stack

| Job | Package | Reference |
| --- | --- | --- |
| HTTP framework | `hono` (5.x) | [hono.md](references/hono.md) |
| Schemas | `zod` (4.x) | [zod.md](references/zod.md) |
| Documented routes | `@hono/zod-openapi` | [hono-zod-openapi.md](references/hono-zod-openapi.md) |
| Validation on plain Hono routes | `@hono/zod-validator` | [hono-zod-validator.md](references/hono-zod-validator.md) |
| API docs UI | `@scalar/hono-api-reference` | [scalar.md](references/scalar.md) |
| IDs and OTPs | `@xerobi/idgen` | [xerobi-idgen.md](references/xerobi-idgen.md) |
| ORM and migrations | `drizzle-orm`, `drizzle-kit` | [drizzle-orm.md](references/drizzle-orm.md) |
| Database | D1 or Postgres | [d1.md](references/d1.md), [postgres.md](references/postgres.md) |
| Tests | `vitest` | [testing.md](references/testing.md) |

Read only the references the task touches. For any task that writes data, also read
[concurrency.md](references/concurrency.md). For anything reachable over a network,
read [security.md](references/security.md). Before adding or upgrading a package,
read [dependencies.md](references/dependencies.md).

## Workflow

1. **Inspect the project.** Read `package.json`, the Wrangler or `cloudflare.config.ts`
   file, the schema and existing routes. Follow what is there.
2. **Check versions.** Run `node <this-skill>/scripts/check-deps.mjs <project-dir>`.
   These libraries move fast, so memory of an API is a lead to verify, not a fact:
   check the installed package's types or its official docs.
3. **New project:** ask single backend or monorepo if unclear, then follow
   [project-setup.md](references/project-setup.md).
4. **Build the whole slice:** schema, migration, store, route, errors, tests.
   Do not leave a "v1 now, harden later" version.
5. **Verify:** type-check, run the tests, and exercise at least one concurrent case
   for every write that guards a limited resource.
6. **Report** what changed, what was verified, and what was not.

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
    migrations to a remote database, deploying.

## Adding other packages

The stack is a default, not a limit. Add a package when it removes real work: prefer a
maintained library over a custom implementation, and a platform feature (Web Crypto,
bindings) over a package. It must pass the checks in
[dependencies.md](references/dependencies.md). Tell the user what you added and why.

## Security review

For an audit, pen test or review of a diff, use the `xerobi-security-audit` skill if it
is installed. [security.md](references/security.md) is the build-time checklist, not an audit.
