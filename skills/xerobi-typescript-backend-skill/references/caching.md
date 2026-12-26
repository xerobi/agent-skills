# Caching with Workers KV

Docs: <https://developers.cloudflare.com/kv/concepts/how-kv-works/>

Code: `src/libs/cache.ts`, used by the product list.

## Rules

- **Cache only what may be stale.** KV is eventually consistent. Never decide stock,
  money, permissions, uniqueness or rate limits from it.
- **Cache-aside with a TTL**, written through `waitUntil`. `expirationTtl` is at least 60 s.
- **Fail open.** A KV error reads from the database; it never fails the request.
- **The key holds everything that changes the answer**, including the user or tenant id
  for private data, and a version prefix (`products:v1:`) so a shape change is safe.
  Keys are limited to 512 bytes.
- **One write per second per key.** Do not write on every request or keep counters.
- Do not rely on delete or overwrite for instant invalidation. If a change must be seen
  at once, do not cache that field.
- Do not cache errors, and do not cache responses that set cookies.

## Which cache

| Data | Use |
| --- | --- |
| Read-heavy JSON, config, feature flags | KV |
| Whole responses such as images, per location | Cache API (`caches.default`), versioned URL |
| Must be correct now | Database, or a Durable Object |

Under heavy load many requests can miss at once. If that hurts the database, add
single-flight in a Durable Object; a `Map` in the isolate only covers one isolate.
