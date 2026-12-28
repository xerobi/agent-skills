# Instructions for AI agents

Use the `xerobi-typescript-frontend-skill` skill if it is installed.

## How to work
1. **Contract first.** Before writing code, create `contracts/<YYYY-MM-DD>-<slug>.md` from
   `contracts/TEMPLATE.md` and show it. Skip only for questions and tiny edits.
2. **Work in batches.** Each batch is a working slice. Keep types and tests passing.
3. **Deliver each batch.** Verify, mark the contract (done, remaining, not verified), and
   report before starting the next.
4. Wait for approval before anything destructive: deploys, deletions, breaking changes.
5. Resuming: read the open contract first.

## Rules
- UI comes from `@xerobi/ui` and Xerobi tokens only. Run `ui:audit` before delivering.
- Every user write is optimistic, rolls back only its own change and says what failed.
- Server data lives in TanStack Query. One `QueryClient` per request.
- Server functions validate input and check the session themselves.
- Auth is `@xerobi/fp-auth` behind `libs/auth.ts`. Follow its skill; never hand-roll auth.
- Check every screen at 360px and 1280px, in light and dark, with a keyboard.
