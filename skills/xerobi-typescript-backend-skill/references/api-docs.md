# API documentation

The OpenAPI document is the contract with every client. It is written with the route, not
afterwards. Code: `libs/openapi.ts`, any `*.routes.ts`; enforced by `test/docs.d1.test.ts`.

## Every operation

- `createRoute`, including admin, upload, image, auth and health routes. A plain Hono
  route is invisible in the document.
- `tags`, a unique `operationId` (client method names come from it), `summary`, and a
  `description` stating who may call it, side effects, idempotency and caching.
- `security` when signed in, matching the middleware.
- Parameters and headers: a `.meta({ description, examples })` on each.
- Request body: a named schema, `required: true`, every field described with limits.
  Uploads list the accepted media types and size.
- Every success status, and every error through `errors(400, 404, ...)`, which also adds
  429, 500 and 504. Each description names the error codes.
- Response headers that clients act on: `idempotent-replayed`, `location`, `set-cookie`,
  `cache-control`.

## Whole document

`info.description` covers authentication, ids, pagination, retries, limits and the error
shape. Add `servers`, a description per tag, and both security schemes.

## Keeping it true

- Schemas validate and document from the same source. Do not write a second type.
- Put the documented behaviour under test.
- A breaking change (removed or renamed field, new required input, changed status) needs a
  new API version or the user's agreement.
- `/docs` and `/openapi.json` are off unless `DOCS_ENABLED=true`. Do not expose them
  publicly without being asked.
