import { env, exports } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'

import { createApp } from '../src/libs/create-app'

type Schema = { description?: string; $ref?: string; properties?: Record<string, Schema>; items?: Schema; anyOf?: Schema[] }
type Operation = {
  operationId?: string
  summary?: string
  description?: string
  tags?: string[]
  security?: unknown[]
  parameters?: { name: string; description?: string }[]
  responses: Record<string, { description?: string }>
}
type Doc = { paths: Record<string, Record<string, Operation>>; components: { schemas: Record<string, Schema> } }

const http = (exports as unknown as { default: Fetcher }).default
const load = async () => (await (await http.fetch('https://api.test/openapi.json')).json()) as Doc
const operations = (doc: Doc) =>
  Object.entries(doc.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, op]) => ({ name: `${method.toUpperCase()} ${path}`, op })),
  )

/** Names of properties that have no description. */
function undescribed(schema: Schema, at: string): string[] {
  const own = Object.entries(schema.properties ?? {}).flatMap(([key, value]) => [
    ...(value.description || value.$ref ? [] : [`${at}.${key}`]),
    ...undescribed(value, `${at}.${key}`),
  ])
  const nested = [...(schema.items ? [schema.items] : []), ...(schema.anyOf ?? [])]
  return [...own, ...nested.flatMap((s) => undescribed(s, at))]
}

describe('API documentation', () => {
  it('documents every route the app serves', async () => {
    const app = createApp({ orders: () => ({}) as never, products: () => ({}) as never })
    const served = app.routes
      .filter((r) => r.method !== 'ALL' && !['/docs', '/openapi.json'].includes(r.path))
      .map((r) => `${r.method} ${r.path.replace(/:(\w+)/g, '{$1}')}`)
    const documented = operations(await load()).map((o) => o.name)
    expect(env).toBeDefined()
    expect([...new Set(served)].sort()).toEqual(documented.sort())
  })

  it('describes every operation, parameter and field', async () => {
    const doc = await load()
    const gaps: string[] = []
    for (const { name, op } of operations(doc)) {
      for (const key of ['operationId', 'summary', 'description'] as const) if (!op[key]) gaps.push(`${name}: ${key}`)
      if (!op.tags?.length) gaps.push(`${name}: tags`)
      for (const p of op.parameters ?? []) if (!p.description) gaps.push(`${name}: parameter ${p.name}`)
      for (const [status, r] of Object.entries(op.responses)) if (!r.description) gaps.push(`${name}: ${status}`)
      for (const status of ['429', '500', '504']) if (!op.responses[status]) gaps.push(`${name}: missing ${status}`)
      if (op.security && !op.responses['401']) gaps.push(`${name}: missing 401`)
    }
    for (const [name, schema] of Object.entries(doc.components.schemas)) gaps.push(...undescribed(schema, name))
    expect(gaps).toEqual([])
    expect(new Set(operations(doc).map((o) => o.op.operationId)).size).toBe(operations(doc).length)
  })

  it('returns the documented error shape for malformed JSON', async () => {
    const res = await http.fetch('https://api.test/orders', {
      method: 'POST',
      headers: { authorization: 'Bearer test-token', 'content-type': 'application/json', 'idempotency-key': 'bad-json-1' },
      body: '{',
    })
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ error: { code: 'validation_failed' } })
  })
})
