# Workflow: contract, batches, delivery

1. **Write the contract** in `contracts/<YYYY-MM-DD>-<slug>.md` from `contracts/TEMPLATE.md`
   before any code. For UI it names each screen and its layout, the components, the queries,
   each write (optimistic or confirmed), the states and any motion. Show it to the user.
2. **Split into batches.** Each is something a person can open and use. A usual order:
   layout and static states, then queries, then writes with rollback, then motion.
3. **After each batch:** typecheck, tests, `ui:audit`, browser check. Mark the contract
   `[x]` done, list what remains and what was not verified, and report.
4. **Ask before** anything destructive or hard to undo. Keep working on unblocked items.
5. **Resuming:** read the open contract first.

A batch is not done while a test fails or a screen was never opened in a browser.
