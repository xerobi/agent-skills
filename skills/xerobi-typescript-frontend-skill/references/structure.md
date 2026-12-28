# Structure

## Single app

```
src/
  routes/        thin: loader, head, layout, compose features
  features/      one folder per domain: api, queries, mutations, components
  components/    app-wide pieces built from @xerobi/ui
  libs/          auth, query client, optimistic hook, motion
  config/        public environment values
  constants/     no logic
  types/         shared types
  utils/         pure functions
  validators/    Zod schemas shared by forms and server functions
  styles/app.css
  router.tsx  start.ts  routeTree.gen.ts (generated, do not edit)
```

## Monorepo

`apps/web` plus `packages/constants`, `types`, `utils`, `validators`, imported as `@repo/*`.
Add `packages/ui` only for shared compositions; base components stay in `@xerobi/ui`. If a
package contains class names, add an `@source` line for it in `app.css`, or Tailwind will not
generate them. A Xerobi backend can join as `apps/api` sharing `validators` and `types`.

## Conventions

- Files `kebab-case`, components `PascalCase`, hooks `useX`.
- Imports use `#/`. Features do not import from each other's internals; lift shared code.
- Server-only code is named `*.server.ts` and is imported only by server functions.
- `features/tasks` and `features/marketing` are examples: replace them, keep the patterns.
  `store.server.ts` is an in-memory demo; a Worker does not keep it between instances.
