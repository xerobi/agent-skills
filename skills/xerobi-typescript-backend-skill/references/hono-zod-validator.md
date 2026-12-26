# @hono/zod-validator

Use it on routes that stay out of the OpenAPI document: internal endpoints, webhooks
after signature checks. Documented routes use `createRoute` instead.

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
