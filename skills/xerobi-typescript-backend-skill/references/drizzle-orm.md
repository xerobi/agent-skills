# drizzle-orm and drizzle-kit

Docs: <https://orm.drizzle.team>

## Version

Stay on the `latest` tag (0.45.x when written). 1.0 is still a release candidate under
`rc`; do not use it unless the user asks. Versions below **0.45.2** have a SQL injection
in identifier escaping (CVE-2026-39356): upgrade on sight.

`drizzle-kit` currently pulls the deprecated `@esbuild-kit/*` chain, which `npm audit`
reports as moderate. It is a development tool. Do not accept
`npm audit fix --force`, which downgrades `drizzle-kit`.

## Schema

- One schema file per dialect: `sqlite-core` for D1, `pg-core` for Postgres.
- Put invariants in the database: `notNull`, `unique`, `references`, `check`. Code paths
  multiply; constraints do not get skipped.
- Ids and columns: [database-design.md](database-design.md). Indexes: [indexing.md](indexing.md).

## Queries

```ts
db.select({ id: t.id, name: t.name }).from(t).where(and(eq(t.ownerId, userId), eq(t.id, id)))
db.update(t).set({ n: sql`${t.n} + ${qty}` }).where(eq(t.id, id)).returning()
```

- Values inside `sql\`\`` are bound parameters. `sql.raw()` is not: never give it input.
- Never pass user input to `sql.identifier()` or `.as()`. Map sort fields through an
  allow-list object.
- `update` and `delete` without `where` touch every row.
- Driver errors are wrapped: inspect `error.cause` (see `errorChain` in the starter).

## Migrations

`drizzle-kit generate`, review the SQL, commit it. Apply with
`npm run db:migrate:local` / `db:migrate:remote` (D1) or `drizzle-kit migrate`.

- Never use `drizzle-kit push` against shared or production data.
- A generated rename may be a drop plus an add. Read the SQL.
- Expand, deploy, backfill, then contract: old and new code run at the same time.
- Never edit an applied migration.
