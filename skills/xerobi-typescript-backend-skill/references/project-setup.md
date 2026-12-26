# Project setup

`<skill>` is this skill's directory. The starter is an orders API that reserves stock:
rename the domain, keep the shape ([structure.md](structure.md)).

```sh
node <skill>/scripts/scaffold.mjs my-api --layout single --db d1 --pm npm
```

| Option | Values |
| --- | --- |
| `--layout` | `single` (default), `monorepo` |
| `--db` | `d1` (default), `pg` |
| `--pm` | `npm` (default), `bun`, `pnpm` |

The script copies files into an empty directory and prints the commands to run. Run them
in order: installs take the `latest` tag, then migrations, types, type-check and tests.
Commit the lockfile. For Postgres, `TEST_DATABASE_URL` must point at a disposable
database, because the suite drops its tables.

With pnpm the script lists `esbuild`, `sharp` and `workerd` under `allowBuilds`, because
they need their install scripts. Add nothing else there without checking the package.

Before the first deploy: set the real `database_id` or Hyperdrive `id`, set
`ALLOWED_ORIGINS`, move `API_TOKEN` to `wrangler secret put API_TOKEN` (local value in
`.dev.vars`), and replace the single-token auth with real identity if more than one
caller exists. Set `compatibility_date` to today.

`assets/patterns/` holds tested Postgres examples (optimistic lock, job claim,
serializable retry, webhook signature, rate limit). Copy what you need into `src/libs/`.

Cloudflare also ships the `cf` CLI with typed `cloudflare.config.ts`. If the project
already uses it, keep it. Do not migrate a project without asking.
