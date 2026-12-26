# @scalar/hono-api-reference

Docs: <https://scalar.com/products/api-references/integrations/hono>

```ts
app.doc31('/openapi.json', { openapi: '3.1.0', info: { title: 'API', version: '1.0.0' } })
app.get('/docs', Scalar({ url: '/openapi.json', pageTitle: 'API' }))
```

`Scalar.serve({ document })` also mounts both together. The config may be a function of
the context.

- The document maps your whole API. In production, disable it or put it behind auth.
  The starter returns 404 unless `DOCS_ENABLED=true`; guard **both** paths.
- The UI script loads from jsDelivr, unpinned by default. If the docs page is exposed
  where tokens are typed into it, pin it:
  `Scalar({ url, cdn: 'https://cdn.jsdelivr.net/npm/@scalar/api-reference@<version>' })`.
- A strict `Content-Security-Policy` blocks the UI. Set a route-specific policy (the
  `nonce` option helps) instead of weakening the global one.
- Do not put real tokens in the configuration or examples.
