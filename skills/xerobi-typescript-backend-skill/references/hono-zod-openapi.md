# @hono/zod-openapi

Docs: the package README (`node_modules/@hono/zod-openapi/README.md`). Needs `zod` 4.
Working example: `assets/starter/src/modules/orders/orders.routes.ts`.

```ts
const app = new OpenAPIHono<AppEnv>({ defaultHook })  // one error shape for all routes
const route = createRoute({ method: 'post', path: '/items/{id}', request, responses })
app.openapi(route, (c) => c.json(body, 201))           // always pass the status
app.doc31('/openapi.json', { openapi: '3.1.0', info: { title: 'API', version: '1.0.0' } })
```

## Behaviour to know

- Set `request.body.required: true`. The default is `false`, and then a request with no
  body reaches the handler with `{}`.
- A body with a missing or wrong `Content-Type` gets 415.
- Only JSON and form bodies with Zod schemas are validated. XML and other media types
  reach the handler unchecked.
- Header schema keys must be lowercase.
- Paths use `{id}` in `createRoute`, but `app.route('/books/:bookId', child)` when mounting.
- `.use()`, `.get()` and friends return a plain `Hono` type. Wrap with `$()` to keep
  `OpenAPIHono`.
- Plain `Hono` routes and sub-apps do not appear in the document. Documentation rules:
  [api-docs.md](api-docs.md).
- `security` in a route only documents it. Enforce it with middleware.
- Response schemas are types and documentation; responses are not filtered at run time.
  Map database rows to an explicit output object (`present()` in `orders.routes.ts`) so
  private columns cannot leak.
- For large apps, register routes on small `OpenAPIHono` instances and combine with
  `.route()` to keep type-checking fast.
