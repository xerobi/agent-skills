import { type OpenAPIHono, z } from '@hono/zod-openapi'
import { Scalar } from '@scalar/hono-api-reference'
import type { MiddlewareHandler } from 'hono'

import type { AppEnv } from '../config/env'
import { ERROR_CODES } from '../constants'

export const ErrorResponse = z
  .object({
    error: z.object({
      code: z.enum(ERROR_CODES).meta({ description: 'Stable code. Branch on this, not on `message`.' }),
      message: z.string().meta({ description: 'Human readable explanation', examples: ['Not enough stock'] }),
      requestId: z.string().meta({ description: 'Quote this when reporting a problem' }),
    }).meta({ description: 'What went wrong' }),
  })
  .openapi('Error')

export const json = <T extends z.ZodType>(schema: T, description: string) => ({
  description,
  content: { 'application/json': { schema } },
})

/** A file body or response. */
export const binary = z.string().meta({ format: 'binary', description: 'Raw file bytes' })

export const header = (description: string) => ({ schema: { type: 'string' as const }, description })

const MEANINGS = {
  400: '`validation_failed`: a parameter, header or body is invalid',
  401: '`unauthorized`: missing or invalid token or session cookie',
  403: '`forbidden`: the role lacks the permission, or a cookie write came from an unknown origin',
  404: '`not_found` or `product_not_found`: no such resource',
  409: '`out_of_stock`: not enough stock',
  413: '`too_large`: the body exceeds the size limit',
  415: '`unsupported_image`: not a JPEG, PNG or WebP image',
  422: '`idempotency_key_reused`: the key was already used with a different request',
  429: '`rate_limited`: wait for the `retry-after` seconds, then retry',
  500: '`internal_error`: unexpected failure. Safe to retry reads and idempotent writes',
  504: '`timeout`: no answer in time. A write may still have happened, so retry with the same key',
} as const

type ErrorStatus = keyof typeof MEANINGS

/** Documents the given errors, plus the ones any route can return. */
export function errors<const S extends readonly ErrorStatus[]>(...statuses: S) {
  const all = [...statuses, 429, 500, 504] as const
  return Object.fromEntries(all.map((s) => [s, json(ErrorResponse, MEANINGS[s])])) as unknown as Record<
    S[number] | 429 | 500 | 504,
    ReturnType<typeof json<typeof ErrorResponse>>
  >
}

export const signedIn: Record<string, string[]>[] = [{ Bearer: [] }, { Cookie: [] }]

export const IdempotencyHeader = z.object({
  'idempotency-key': z.string().min(8).max(128).meta({
    description: 'A unique value per operation, such as a UUID. Send the same value when retrying.',
    examples: ['9f1c2a54-6f0e-4d8a-9c3b-1a2b3c4d5e6f'],
  }),
})

const DESCRIPTION = `
## Authentication
Services send \`Authorization: Bearer <token>\`. Browsers use the \`__Host-session\` cookie from
\`POST /auth/session\` with \`credentials: 'include'\`. Roles: \`admin\`, \`customer\`.

## IDs
Every \`id\` is a UUID v4.

## Pagination
Lists return \`items\` and \`nextCursor\`. Pass \`nextCursor\` as \`cursor\` for the next page. \`null\` means
there are no more.

## Retries
Writes that add or create need an \`Idempotency-Key\` header. A retry with the same key has no
second effect.

## Limits
Requests are rate limited per address and per user. Bodies are limited to 64 KB, photos to 5 MB.

## Errors
Every error has the shape \`{ "error": { "code", "message", "requestId" } }\`.
Every response carries \`x-request-id\`.
`

export function mountDocs(app: OpenAPIHono<AppEnv>) {
  const guard: MiddlewareHandler<AppEnv> = async (c, next) =>
    c.env.DOCS_ENABLED === 'true' ? next() : c.notFound()

  const registry = app.openAPIRegistry
  registry.registerComponent('securitySchemes', 'Bearer', {
    type: 'http',
    scheme: 'bearer',
    description: 'Service token',
  })
  registry.registerComponent('securitySchemes', 'Cookie', {
    type: 'apiKey',
    in: 'cookie',
    name: '__Host-session',
    description: 'Signed session cookie for browsers',
  })
  app.use('/openapi.json', guard)
  app.use('/docs', guard)
  app.doc31('/openapi.json', (c) => ({
    openapi: '3.1.0',
    info: { title: 'Orders API', version: '1.0.0', description: DESCRIPTION },
    servers: [{ url: new URL(c.req.url).origin, description: 'This deployment' }],
    tags: [
      { name: 'Products', description: 'Catalogue, stock and photos' },
      { name: 'Orders', description: 'Placing and listing your orders' },
      { name: 'Images', description: 'Resized product photos' },
      { name: 'Auth', description: 'Browser sessions' },
      { name: 'Health', description: 'Checks for monitoring and deploys' },
    ],
  }))
  app.get('/docs', Scalar({ url: '/openapi.json', pageTitle: 'Orders API' }))
}
