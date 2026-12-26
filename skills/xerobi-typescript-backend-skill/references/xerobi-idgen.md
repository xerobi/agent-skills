# @xerobi/idgen

Full API: `node_modules/@xerobi/idgen/README.md`. It is pre-1.0, so check the README
after an upgrade.

```ts
import { idgen } from '@xerobi/idgen'

idgen.generate('user')        // usr_...
idgen.generate('order')       // ord_...
idgen.is('order', value)      // validates prefix, length, alphabet
```

Zod: `z.string().refine((v) => idgen.is('order', v), { error: 'Invalid order id' })`.

| Need | Use |
| --- | --- |
| Public primary key | prefixed `idgen` |
| Sortable by creation time | `generateULID()` or `uuidgen.v7()` (both reveal the time) |
| Compact `BIGINT` | Snowflake, with a unique `nodeId` per running generator. Workers isolates cannot guarantee that, so avoid it there unless a coordinator assigns nodes |
| One-time codes | `createOTPGenerator` |

## Prefixes

Use the built-in kinds (`user`, `org`, `order`, `payment`, `request`, and so on). For new
ones, extend; passing `prefixes` alone **replaces** the whole map:

```ts
new IdGenerator({ prefixes: { ...DEFAULT_PREFIXES, product: 'prod' } })
```

The starter uses the built-in `record` kind for products.

## OTP

- `salt` is required: a long secret binding.
- The default `MemoryStorage` is per isolate. In Workers, provide an adapter.
- `verify()` reads then writes the attempt counter, so a KV or plain D1 adapter can let
  parallel guesses share one attempt. Where the limit must be exact, serialise verify in
  a Durable Object keyed by the identifier.
- Rate limit issuing by identifier and IP. Return one generic failure message.

IDs are not authorization and not session secrets.
