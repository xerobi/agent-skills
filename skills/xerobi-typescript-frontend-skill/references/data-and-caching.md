# Data, caching and loading

## Setup

`router.tsx` creates a `QueryClient` in `getRouter()` (one per request on the server) and calls
`setupRouterSsrQueryIntegration`, so data fetched during SSR reaches the browser without a
second request. `defaultPreloadStaleTime: 0` leaves freshness to Query.

## The shape of a feature

```
features/<name>/
  api.ts         server functions: validator, session check
  queries.ts     key factory and queryOptions
  mutations.ts   optimistic hooks
  *.tsx          components
```

```ts
export const taskKeys = {
  all: ['tasks'] as const,
  list: () => [...taskKeys.all, 'list'] as const,
}
export const tasksQuery = () =>
  infiniteQueryOptions({ queryKey: taskKeys.list(), queryFn: /* ... */ })
```

Define options once and use them in the loader, the component and the mutation. Keys hold
every input of the query (id, filters, search, sort).

## Loading a route

```ts
loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(tasksQuery()),
pendingComponent: PagePending,
errorComponent: PageError,
```

Read with `useSuspenseQuery` / `useSuspenseInfiniteQuery`. For a normal query use
`ensureQueryData`. Start independent requests in parallel (`Promise.all`), never one after
another. For below-the-fold data call `prefetchQuery` without awaiting and give it its own
`Suspense` boundary. With `defaultPreload: 'intent'` data starts loading on hover.

## Freshness

| Data | `staleTime` |
| --- | --- |
| Live (status, balances) | `STALE_TIME.live`, plus `refetchInterval` if needed |
| Normal lists and records | `STALE_TIME.default` (30 s) |
| Reference data (roles, categories) | `STALE_TIME.reference` (5 min) |

Set it per query. After a write, invalidate the narrowest key that covers the change.

## Lists, search, pagination

- Paginate on the server with a cursor. Never load a whole table.
- Debounce search input (about 300 ms), put the term in the URL with a Zod `validateSearch`,
  and in the key. Use `placeholderData: keepPreviousData` so results do not flash empty.
- Pass the query `signal` to `fetch` so stale searches are cancelled.
- Avoid a query per row (N+1): the list response carries what rows show.
- Very long lists: virtualise.

## States

Loading: `Skeleton` shaped like the content. Empty: `EmptyContent` with the next action.
Error: what failed and a retry button. A background refetch keeps the old data on screen.

## HTTP caching

Public pages with no per-user content may set route `headers` with `Cache-Control`. Never do
this on a page that renders a session. Whether Cloudflare's edge caches SSR responses depends
on the cache configuration: check the response headers on a real deploy. Do not persist
private query data to `localStorage`, and call `queryClient.clear()` on sign out.

## Calling a separate backend

Keep the browser talking to server functions and let them call the API. Tokens stay on the
server, timeouts and errors are handled in one place, and responses are validated with Zod.
