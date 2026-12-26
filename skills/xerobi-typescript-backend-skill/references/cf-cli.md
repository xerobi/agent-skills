# cf CLI and cloudflare.config.ts

New projects use `cf`, Cloudflare's CLI (generally available 8 December 2026), with a typed
`cloudflare.config.ts` and the Cloudflare Vite plugin. Verified here with cf 1.4.0; it
needs Node 22.19 or later, and the config file does not run under Bun.

Docs: https://developers.cloudflare.com/cf/ (Wrangler users: `/cf/wrangler/`).

## Wrangler status

Wrangler still works and is not yet deprecated. Cloudflare's launch post says that after
the `cf` beta ends it will release a final major Wrangler version that points to `cf`, then
provide maintenance support for 18 months. Re-read the current docs before quoting a date.

## Existing Wrangler projects

Keep them on Wrangler until the user asks to migrate. `cf` can still manage account
resources next to it, with its own login. `cf dev`, `cf build` and `cf deploy` do not read
Wrangler files, and Wrangler does not read `cloudflare.config.ts`.

When asked to migrate:

1. Commit first, then preview with `cf migrate --dry-run`, then `cf migrate`.
2. Resolve every TODO. An incomplete config contains a `throw` on purpose; remove it only
   after the TODOs are done. D1 `migrations_dir` is one: it becomes `--dir` on the command.
3. Finish by hand what it does not change: package scripts, Vite plugin and `vite.config.ts`,
   Vitest `config: true`, tsconfig types, CI, and Durable Object migrations or Workflows.
4. Check `env` blocks, which become `--mode` cases in the config.
5. Run typecheck, tests and `cf build`, then compare bindings in `cf deploy --prebuilt --dry-run`.
6. Delete the Wrangler file only when nothing still runs `wrangler`.

## Finding commands

The command set is generated from the API, so search instead of guessing:

```bash
cf cli search "add a worker secret"   # describe the task; no names, IDs or tokens
cf <command> --help
cf schema <command without cf>        # request shape
cf docs search "queue consumers"
```

## Safety

- **cf acts on the live account by default.** `--local` works only for some D1, KV and R2
  commands. Check which target a command has before running it.
- Preview changes with `--dry-run`. Ask the user before any command that creates, deletes or
  changes remote resources, secrets or deployments.
- Resources are addressed by ID, not name.
- `CF_SEND_TELEMETRY=false` turns telemetry off.

## Daily commands

| Task | Command |
| --- | --- |
| Sign in | `cf auth login` (CI: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) |
| Dev server | `cf dev` |
| Binding and runtime types | `cf workers types` |
| Build, then deploy that build | `cf build`, `cf deploy --prebuilt` |
| Preview a deploy | `cf deploy --prebuilt --dry-run` |
| Create D1 | `cf d1 create --name orders` |
| D1 migrations | `cf d1 migrations apply <ID> --dir migrations/d1 --local` (drop `--local` for remote) |
| Local D1 SQL | `cf d1 raw <ID> --local --sql "select 1"` (`d1 query` has no local form) |
| KV, R2, Queue | `cf kv namespaces create --title X`, `cf r2 buckets create --name X`, `cf queues create --queue-name X` |
| Hyperdrive | `cf hyperdrive create --body '<json>'`, see postgres.md |
| Secrets | `cf workers secrets update NAME --worker orders-api --type secret_text`, value piped on stdin |
| Live logs | `cf observability tail --worker orders-api` |
| Versions | `cf workers versions list --worker orders-api` |
| Roll back | `cf workers deployments create --worker orders-api --strategy percentage --versions '[{"version_id":"<id>","percentage":100}]'` |

## Config notes

- Import the entry with `with { type: 'cf-worker' }`; tsconfig needs `allowImportingTsExtensions`.
- Vars are `bindings.text()`, secrets `bindings.secret()` (values in `.dev.vars` locally).
- Queue consumers and cron go in `triggers`; producers are `bindings.queue()`.
- A config function receives `{ mode, isPreview }`; Vitest sets mode `test`.
- Local state is in `.cloudflare/state`, separate from Wrangler's `.wrangler/`.
- The starter's D1 ID `11111111-1111-4111-8111-111111111111` is a placeholder. `cf` rejects
  an all-zero ID. Changing the ID starts an empty local database, so migrate again.
