# @xerobi/idgen

Full API: `node_modules/@xerobi/idgen/README.md`. It is pre-1.0, so check the README after
an upgrade. Web Crypto only: Workers, browsers, React Native with a `crypto` polyfill,
Node 20+, Bun.

## Choose

| Need | Use |
| --- | --- |
| Database primary key (private) | `uuidgen.v7()` |
| Public id of a row | `uuidgen.v4()` ([database-design.md](database-design.md)) |
| Readable, typed reference: request id, file key, support code | prefixed `idgen` |
| Sortable 26-character id | ULID |
| Sortable 64-bit integer | Snowflake |
| Opaque, unsortable short string | CUID2 |
| Deterministic id from a name | UUID v5 |
| One-time passcode | OTP generator |

## All ID types

```ts
import {
  idgen, IdGenerator, DEFAULT_PREFIXES,
  uuidgen, UuidGenerator, UUID_NAMESPACES, UUID_NIL, UUID_MAX,
  ulidgen, generateULID, isULID,
  createSnowflakeGenerator, isSnowflake,
  cuidgen, generateCuid, createCuidGenerator, isCuid,
  createOTPGenerator,
} from '@xerobi/idgen'
```

### 1. Prefixed random id

```ts
idgen.generate()            // 32 random characters, no prefix
idgen.generate('order')     // ord_...
idgen.is('order', value)    // prefix, length, alphabet
```

Default alphabet excludes `0 1 l o`. Built-in kinds (35):

| Group | kind `prefix` |
| --- | --- |
| Identity | user `usr`, organization `org`, team `team`, member `mem`, workspace `ws`, project `prj`, invite `ivt` |
| Auth | session `ses`, apiKey `key`, token `tok`, device `dev` |
| Content | file `f`, folder `fld`, variant `var`, uploadSession `up`, document `doc`, attachment `att`, comment `cmt`, tag `tag`, link `lnk` |
| Records | domain `dom`, record `rec` |
| Operations | request `req`, event `evt`, job `job`, task `tsk`, webhook `whk`, notification `ntf`, auditLog `aud` |
| Billing | customer `cus`, subscription `sub`, plan `pln`, order `ord`, invoice `inv`, payment `pay` |

```ts
new IdGenerator({ prefixes: { ...DEFAULT_PREFIXES, product: 'prod' }, length: 21 })
```

Passing `prefixes` without the spread **replaces** the whole map.

### 2. UUID versions 1, 3, 4, 5, 6, 7

```ts
uuidgen.generate()                          // v7
uuidgen.v4()                                // random
uuidgen.v7()                                // time ordered
uuidgen.v1()  ;  uuidgen.v6()               // timestamp and node; v6 sorts
uuidgen.v3(name, UUID_NAMESPACES.DNS)       // from a name, MD5
uuidgen.v5(name, UUID_NAMESPACES.URL)       // from a name, SHA-1
uuidgen.is(value, 4)                        // specific version
uuidgen.versionOf(value)
uuidgen.strip(value) ; uuidgen.hyphenate(hex) ; uuidgen.toBytes(value) ; uuidgen.fromBytes(b)
uuidgen.v1ToV6(value) ; uuidgen.v6ToV1(value)
new UuidGenerator({ version: 4, hyphens: false })
```

Name-based ids (v3, v5) are guessable from the input. Versions 2 and 8 are not supported.

### 3. ULID

```ts
generateULID()              // 26 characters, sortable by time
ulidgen.time(value)         // timestamp
ulidgen.decode(value)
isULID(value)
```

### 4. Snowflake

```ts
const ids = createSnowflakeGenerator({ nodeId: 7 })
ids.generate()              // decimal string
ids.generateBigInt()        // bigint
ids.decode(value)           // timestamp, nodeId, sequence
isSnowflake(value)
```

Predictable. Two running generators must not share a `nodeId`, which Workers isolates
cannot guarantee, so use it there only if a coordinator assigns nodes. Keep it a string
in JSON.

### 5. CUID2

```ts
generateCuid()                              // 24 characters, a-z 0-9
createCuidGenerator({ length: 10 }).generate()   // 2 to 32
isCuid(value)                               // shape only
```

Short lengths collide sooner: keep the default for keys.

### 6. OTP

```ts
const otp = createOTPGenerator({ salt: env.OTP_SECRET, storage })  // salt: 16+ chars
const { code, expiresAt } = await otp.generate('login:usr_1')      // 6 digits, 5 min, 5 tries
const result = await otp.verify('login:usr_1', input)
await otp.has(identifier) ; await otp.revoke(identifier)
```

Algorithms: `numeric`, `alphabetic`, `alphanumeric`, `hex`, or a custom `charset`.

- The default `MemoryStorage` is per isolate. In Workers, provide an adapter.
- `verify()` reads then writes the attempt counter, so a KV or plain D1 adapter can let
  parallel guesses share one attempt. Where the limit must be exact, serialise verify in
  a Durable Object keyed by the identifier.
- Rate limit issuing by identifier and IP. Return one generic failure message.

IDs are not authorization and not session secrets.
