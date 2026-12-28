# Optimistic UI

The screen shows the result of an action before the server answers, and quietly corrects
itself if the server disagrees. Use `useOptimisticMutation` from `libs/optimistic.ts`.

## When not to be optimistic

Wait for the server, and show `loading` on the button, when a wrong optimistic result would
mislead or cannot be undone:

- payments, orders, transfers, anything about money or stock
- sign in, sign out, password, roles and permissions
- irreversible deletion of important data (also confirm in an `AlertDialog`)
- the server decides the result (a price, a coupon, availability, a generated file)
- sending something outside the app (email, publish)

Say in the contract which writes are confirmed and why.

## The five steps

| Step | In the hook | Why |
| --- | --- | --- |
| Cancel refetches | built in | an older response would overwrite the new value |
| Remember enough to undo | `snapshot` | only the changed field or position |
| Change the cache | `apply` | must be pure |
| Undo on error | `revert` | undo this change only, never restore the whole old cache |
| Merge and refetch | `confirm`, built in | refetch once, after the last related write |

```ts
export function useToggleTask(id: string) {
  return useOptimisticMutation<TaskPages, boolean, Task, boolean | undefined>({
    queryKey: taskKeys.list(),
    scope: `task-${id}`, // writes to one record run in order
    mutationFn: (done) => updateTask({ data: { id, done } }),
    snapshot: (cache) => findItem(cache, id)?.done,
    apply: (cache, done) => patchItem(cache, id, { done }),
    revert: (cache, previous, done) =>
      previous === undefined || findItem(cache, id)?.done !== done
        ? cache // a newer click owns the value now
        : patchItem(cache, id, { done: previous }),
    onError: () => toast.add({ title: "Couldn't update the task", type: 'error' }),
  })
}
```

`features/tasks/mutations.ts` in the starter shows create, update and delete.

## Create

- Temporary id `temp-<idempotencyKey>`. Disable actions on the row until the server id arrives.
- Generate the idempotency key once per intent, at submit. A retry reuses it, so it cannot
  create a duplicate. The server must honour the key.
- Keep the React `key` stable when the id changes (`rowKey`), or the row remounts.
- Clear the input at once. On failure offer "Try again" with the same variables, so the text
  is not lost.

## Delete

Record the neighbours, not only the index: after several deletes an index is wrong. Restore
with `restoreItem`.

## Rapid actions

- Same record: share a `scope`, so requests run in order and the last intent wins.
- Different records: no shared scope; they run in parallel.
- Never disable the control while its request runs.

## The same record in several caches

A record shown in a list and on a detail page lives under two keys. Either update both in
`apply` and `revert`, or update one and invalidate the other in `onSettled`. Counts and totals
derived by the server are invalidated, not guessed, unless the change to them is certain.

## One-off cases without the cache

If only the component that fires the write shows it, render `mutation.variables` while
`mutation.isPending` instead of editing the cache. Once a second place shows the data, move
to the cache.

## Telling the person

- Success is already visible; do not toast it.
- Failure: a toast naming the item and, when safe, a retry. A field error from the server goes
  next to the field.
- The row returning is not enough on its own: screen readers need the message.
- Offline: TanStack Query pauses mutations by default and resumes them when the connection
  returns, so show that changes are waiting. Queued writes are lost on reload unless persisted.

## Test each write

Success confirms; failure removes only its own change; a second action made during the first
survives the first one failing. See `test/optimistic.test.tsx`.
