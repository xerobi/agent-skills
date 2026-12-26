# Working method: contract, batches, delivery

Applies to any AI agent (or person) changing a project with this skill. Skip it only for a
question, or a change of a few lines in one file.

## 1. Contract first

Before writing code, read the project, then write `contracts/<YYYY-MM-DD>-<slug>.md` from
`assets/agent/contract-template.md` and show it to the user. It states what will be
written, what will not, the batches, and how each batch is proven.

- Make assumptions visible. Ask only what changes the design and cannot be found out.
- Continue without waiting for approval unless the user asks to approve, or the work
  includes something destructive or hard to undo (data migration, deploy, deletion,
  public API break). Then stop and wait.

## 2. Work in batches

- A batch is a vertical slice that works on its own and can be reviewed in one sitting.
  Order by dependency: schema, then store, then route and docs, then extras.
- Keep the project passing after every batch. No batch ends with broken types or tests.
- Do not start the next batch before the current one is verified and recorded.

## 3. Deliver after each batch

1. Run type-check and tests.
2. Update the contract: tick finished items, add evidence, move the batch to **Done**, and
   keep **Remaining** true.
3. Tell the user in a few lines: what changed, how it was checked, what is left, and
   anything that differs from the contract.

Commit per batch only if the user allows commits.

## Changes and honesty

- New or changed scope: edit the contract first and say so.
- Tick an item only when it is verified. Otherwise mark it `[!]` with the reason.
- Never delete an unfinished item to make the contract look complete.

## Resuming

Read the open contract in `contracts/` first, verify the last ticked batch still passes,
and continue from the first open item.
