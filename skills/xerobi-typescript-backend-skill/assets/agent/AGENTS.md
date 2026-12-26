# Instructions for AI agents

Use the `xerobi-typescript-backend-skill` skill if it is installed.

## How to work
1. **Contract first.** Before writing code, create `contracts/<YYYY-MM-DD>-<slug>.md` from
   `contracts/TEMPLATE.md` and show it. Skip only for questions and tiny edits.
2. **Work in batches.** Each batch is a working slice. Keep types and tests passing.
3. **Deliver each batch.** Verify, mark the contract (done, remaining, not verified), and
   report before starting the next.
4. Wait for approval before anything destructive: migrations on remote data, deploys,
   deletions, breaking API changes.
5. Resuming: read the open contract first.

## Rules
- Cloudflare: use the project's CLI. New projects use `cf` with `cloudflare.config.ts`; do not
  migrate a Wrangler project unasked. `cf` hits the live account unless `--local` is given.
- Tables: `id` UUID v7 (private key), `public_id` UUID v4. Never expose `id`.
- Every query gets an index; check it with `EXPLAIN`.
- Every route is a `createRoute` with full documentation; `npm test` checks it.
- Scope queries by the authenticated owner. Bound SQL parameters only.
- Writes that add or create take an `Idempotency-Key`. No read-then-write on shared state.
