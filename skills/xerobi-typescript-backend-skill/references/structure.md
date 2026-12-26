# Source structure

Use this layout for new code. In an existing project with another layout, follow it and
do not move files unasked.

## Single backend

```text
src/
├─ config/       env and binding types, parsing of vars
├─ constants/    limits, error codes (index.ts)
├─ database/     Drizzle schema (client setup if shared)
├─ libs/         app factory, router, errors, cache, session, logger, resilience
├─ middleware/   auth, rbac, rate limit, security, request log, error handler
├─ modules/
│  └─ orders/
│     ├─ orders.routes.ts      HTTP only
│     ├─ orders.validator.ts   Zod schemas
│     ├─ orders.store.ts       interface
│     └─ orders.store.d1.ts    queries (or .pg.ts)
│        products.photo-job.ts  queue consumer (in modules/products)
├─ types/        shared types (index.ts)
├─ utils/        pure helpers (index.ts)
└─ index.ts      wiring only
```

Add `services/` inside a module only when business rules outgrow the route and store.
Keep a `.gitkeep` in a folder that is still empty.

## Monorepo

`types`, `constants`, `utils` and `validators` are separate packages. Each app keeps the
rest.

```text
apps/api/src/    config/ database/ libs/ middleware/ modules/ index.ts
packages/
├─ constants/    @repo/constants
├─ utils/        @repo/utils
├─ validators/   @repo/validators   one <module>.validator.ts per module
└─ types/        @repo/types
```

Rename `@repo` to the project's scope. Do not publish under `@xerobi` unless asked.

## Dependency direction

```text
constants, utils  ->  nothing
validators        ->  constants, zod, @xerobi/idgen
types             ->  validators (z.infer)
apps              ->  any package
```

- Packages never import from an app, and never form a cycle.
- Import a package or folder through its `index.ts`, never a deep path.
- Packages must run in browsers and React Native too: no bindings, `hono`, or database code.
- Validators use plain `zod` with `.meta({ id: 'Name' })` for OpenAPI component names, so
  clients do not pull in server libraries.
- One `zod` version across the workspace: check with `npm ls zod` or `bun pm why zod`.
- Refinements that use a type guard (`idgen.is`) narrow the inferred type. Annotate
  `(v): boolean` when database rows hold plain strings.
- Packages export TypeScript source, which Wrangler and Vitest bundle. A package that is
  published to a registry needs a build step.
