import { createMiddleware } from 'hono/factory'
import { routePath } from 'hono/route'

import type { AppEnv } from '../config/env'
import { logger } from '../libs/logger'

/**
 * One line per request. Query p95 from `durationMs` grouped by `route`.
 * In Workers the clock only advances on I/O, so this measures time spent waiting.
 */
export const requestLog = createMiddleware<AppEnv>(async (c, next) => {
  const start = Date.now()
  await next()
  logger.info('request', {
    requestId: c.get('requestId'),
    method: c.req.method,
    route: routePath(c, -1),
    status: c.res.status,
    durationMs: Date.now() - start,
    userId: c.get('userId'),
  })
})
