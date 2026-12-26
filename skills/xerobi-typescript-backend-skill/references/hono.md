# hono

Docs: <https://hono.dev/docs> · v4 to v5: <https://hono.dev/docs/guides/migrating-to-v5>

## Version 5 changes that bite

Most older examples are written for Hono 4.

- ESM only; Node.js 22.12+; `moduleResolution` must be `bundler`, `node16` or `nodenext`.
- Runtime adapters moved to `@hono/*` packages. `hono/cloudflare-pages` is gone.
- `c.req.json()` returns `unknown`. Use `c.req.valid()`.
- `c.json(undefined)` throws.
- Signed cookies include the cookie name: v4 cookies fail verification.
- `app.fire()`, `app.mount()`, `c.req.routePath` and `matchedRoutes` were removed.
- Non-`Error` throws now reach `onError`.
- Wildcard matching changed; re-test route guards such as `/files/*`.

Read the migration guide before upgrading an existing app.

## Conventions

- Build the app in a factory that receives its dependencies (`createApp(stores)`), so
  tests can swap them.
- Type `Bindings` and `Variables` once (`AppEnv`).
- Middleware order: request ID, secure headers, CORS, body limit, auth, rate limit, routes.
- `app.use('/orders/*', auth)` also covers `/orders`. Test that a guarded route returns 401.
- One `onError` turns known errors into responses and hides the rest.
- Modules mounted through another router's `fetch` skip the parent's middleware,
  including CORS. Mount with `app.route()`.

## Built-in middleware to use before reaching for a package

`hono/bearer-auth`, `hono/jwt`, `hono/body-limit`, `hono/cors`, `hono/csrf`,
`hono/secure-headers`, `hono/request-id`, `hono/timeout`, `hono/logger`, `hono/cookie`.

Compare secrets with `timingSafeEqual` from `hono/utils/buffer` (strings only in v5),
and never when the expected secret is empty or missing.

With `hono/jwt`, pin the algorithm and check issuer and audience.
