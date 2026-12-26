import { type OpenAPIHono, z } from '@hono/zod-openapi'
import { Scalar } from '@scalar/hono-api-reference'
import type { MiddlewareHandler } from 'hono'

import type { AppEnv } from '../config/env'

export const ErrorResponse = z
  .object({ error: z.object({ code: z.string(), message: z.string(), requestId: z.string() }) })
  .openapi('Error')

export const json = <T extends z.ZodType>(schema: T, description: string) => ({
  description,
  content: { 'application/json': { schema } },
})

export function mountDocs(app: OpenAPIHono<AppEnv>) {
  const guard: MiddlewareHandler<AppEnv> = async (c, next) =>
    c.env.DOCS_ENABLED === 'true' ? next() : c.notFound()

  app.openAPIRegistry.registerComponent('securitySchemes', 'Bearer', {
    type: 'http',
    scheme: 'bearer',
  })
  app.use('/openapi.json', guard)
  app.use('/docs', guard)
  app.doc31('/openapi.json', { openapi: '3.1.0', info: { title: 'Orders API', version: '1.0.0' } })
  app.get('/docs', Scalar({ url: '/openapi.json', pageTitle: 'Orders API' }))
}
