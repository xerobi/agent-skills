# zod

Docs: <https://zod.dev>. In route files that feed OpenAPI, import `z` from
`@hono/zod-openapi`; elsewhere import from `zod`.

## Zod 4 forms

`z.email()`, `z.url()`, `z.uuid()`, `z.iso.datetime()`, `z.int()`, `z.strictObject()`,
`{ error: '...' }` for messages, `z.prettifyError(error)`, `z.flattenError(error)`.

## Traps

| Code | Result | Use instead |
| --- | --- | --- |
| `z.coerce.boolean().parse('false')` | `true` | `z.stringbool()` |
| `z.coerce.number().parse('')` | `0` | `z.coerce.number().int().min(1)` or reject empty first |
| `z.object()` with extra keys | silently stripped | `z.strictObject()` for request bodies |
| `.partial()` on a schema with `.default()` | the default is still applied | define the PATCH schema without defaults |

The last one matters: `z.object({ role: z.string().default('user') }).partial().parse({})`
returns `{ role: 'user' }`, which a PATCH handler would write over the stored value.

## Rules

- Bound every input: `.max()` on strings and arrays, `.min().max()` on numbers, a
  clamped `limit` on list endpoints.
- Money is integer minor units, never a float.
- Never spread a parsed body into an insert when the table has server-owned columns.
  Pick the fields.
- A refinement that hits the database is not a uniqueness guarantee. Use a constraint.
