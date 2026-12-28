# Tooling, tests and checks

## New project

```bash
node scripts/scaffold.mjs <dir> --layout single|monorepo --pm npm|bun|pnpm
```

It copies the starter and prints the install commands, which pull the latest versions. Run
them, then `build`, `typecheck`, `test`, `ui:audit`. `build` writes `routeTree.gen.ts`, which
`typecheck` needs. After installing, check each new package is maintained.

## Scripts

| Script | Runs |
| --- | --- |
| `dev` | `cf dev` |
| `build` | `cf build` |
| `types` | `cf workers types` |
| `typecheck` | `tsc` |
| `test` | `vitest run` |
| `ui:audit` | token and component text check |
| `deploy` | `cf build && cf deploy --prebuilt` |

`cloudflare.config.ts` holds name, compatibility date and bindings. `cf` acts on the live
account for resource commands unless `--local` is given: ask before deploying.

## Tests

`vitest.config.ts` runs components in jsdom, separate from the Workers runtime. Mock the
server functions, render with a fresh `QueryClient`, and query by role and name.

Cover: each optimistic write succeeding, failing and overlapping; keyboard use; an axe check;
empty and error states. jsdom cannot judge contrast or layout, so also open the app.

## Browser check

At 360px and 1280px, light and dark: no horizontal scroll, side padding present, focus
visible. Block the write request and confirm the screen rolls back and says so.

## Audit

`ui:audit` catches hex colours, arbitrary values, numeric steps, palette colours, raw text
sizes, physical directions and native controls. A justified exception carries a
`design-allow: <reason>` comment on that line. It is a text check, not a proof.
