# Performance: queries, search, compression, latency

## No N+1 queries

One request runs a fixed number of queries, whatever the page size.

```ts
// WRONG: 1 + n queries
for (const order of orders) order.product = await products.find(order.productId)
```

- Join (`OrderStore.list` does), or collect ids and use one `inArray` query. D1 allows 100
  bound values per query, so chunk long lists.
- Check the Drizzle query log or the D1 spans in a trace: the count must not grow with rows.
- Every list is paginated with a maximum size. Use keyset (cursor) pagination, not
  `OFFSET`, and index the filter and sort columns (`orders_user_created`).

## Search

Server: bind the term (never build SQL), require 2 to 64 characters, limit results, rate
limit, cache public results. The starter's substring match scans the table: use D1 FTS5 or
Postgres `pg_trgm` for large data.

Client: **debounce** and cancel the earlier request, or old results can arrive last.

```ts
useEffect(() => {
  const term = input.trim()
  if (term.length < 2) return
  const controller = new AbortController()
  const timer = setTimeout(() => {
    fetch(`${API}/products?q=${encodeURIComponent(term)}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(setResults)
      .catch((error) => { if (!controller.signal.aborted) setError(error) })
  }, 300)
  return () => { clearTimeout(timer); controller.abort() }
}, [input])
```

With TanStack Query, debounce the value and pass its `signal` to `fetch`. Debouncing saves
traffic; it is not a security control.

## Compression (Brotli)

Cloudflare compresses text responses, including JSON, at the edge according to the
client's `Accept-Encoding`. **Do not compress in the Worker**, and do not add
`hono/compress`.

- Which algorithm is used by default depends on the zone plan. To require Brotli, add a
  Compression Rule for the zone: match the API hostname, choose Brotli, then Auto as the
  fallback.
- Images are already compressed. WebP is not compressed again.
- Verify on the deployed domain, not locally:
  `curl -sI -H 'accept-encoding: br' https://api.example.com/products | grep -i content-encoding`

## p95 latency

Agree a budget per route (starting point: reads 300 ms, writes 800 ms) and measure it in
production: query `durationMs` from the request log, grouped by `route`, in Workers
Observability, and alert on it. Averages hide slow requests.

To improve it: cut round trips (batch, join), add the index, cache public reads, move slow
work to a queue, and place the Worker near the database
([Smart Placement](https://developers.cloudflare.com/workers/configuration/placement/)).
