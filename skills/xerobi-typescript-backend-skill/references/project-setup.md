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

Before the first deploy: create the resources, put their IDs in `cloudflare.config.ts`, set
`ALLOWED_ORIGINS`, and replace the single-token auth with real identity if more than one
caller exists. Set `compatibilityDate` to today.

```sh
cf auth login
cf d1 create --name orders
cf kv namespaces create --title orders-cache
cf r2 buckets create --name orders-photos
cf queues create --queue-name orders-jobs
cf queues create --queue-name orders-jobs-dlq
```

Secrets `API_TOKEN` and `SESSION_SECRET`: locally in `.dev.vars`. A first deploy takes them
from `SECRETS_FILE=.env.production npm run deploy` (gitignored file, delete it afterwards);
later, `cf workers secrets update` ([cf-cli.md](cf-cli.md)).

Give each rate limiter a `namespace_id` unused in the account. Deploy with
`scripts/deploy.mjs` ([resilience.md](resilience.md)).

`assets/patterns/` holds tested Postgres examples (optimistic lock, job claim,
serializable retry, webhook signature). Copy what you need into `src/libs/`.

The starter uses `cf` and `cloudflare.config.ts`. In an existing project keep the CLI it
already uses, and do not migrate without being asked ([cf-cli.md](cf-cli.md)).
