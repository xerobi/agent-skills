# @hono/zod-validator

API endpoints use `createRoute`, so they are documented ([api-docs.md](api-docs.md)); the
starter does not install this package. Add it only for a route that must stay out of the
OpenAPI document, such as an inbound webhook after its signature check.

```ts
const strictBody = zValidator('json', Schema, (result, c) => {
  if (!result.success) return c.json({ error: { code: 'validation_failed' } }, 400)
})
app.post('/internal/thing', strictBody, (c) => c.json(c.req.valid('json')))
```

Targets: `json`, `form`, `query`, `param`, `header`, `cookie`.

- Without a hook, the default error response exposes Zod's internal issues and does not
  match your API's error shape. Always pass one.
- **A `json` request without a JSON `Content-Type` is validated as `{}`.** If every field
  is optional, it passes and the real body is ignored. Require at least one field, or
  check the header.
- `header` keys are lowercase.
- Read values with `c.req.valid()`, not by parsing the request again.
