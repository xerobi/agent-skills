import { createMiddleware } from 'hono/factory'

import type { AppEnv } from '../config/env'
import { ERROR_CODES } from '../constants'
import { fail } from '../libs/errors'

/**
 * Cloudflare's native limiter. Counts are per location and approximate:
 * good against abuse, not for billing or exact quotas.
 * `user` must run after `auth`.
 */
export const rateLimit = (by: 'ip' | 'user') =>
  createMiddleware<AppEnv>(async (c, next) => {
    const id = by === 'user' ? c.get('userId') : (c.req.header('cf-connecting-ip') ?? 'unknown')
    const { success } = await c.env.RATE_LIMITER.limit({ key: `${by}:${id}` })
    if (!success) {
      c.header('retry-after', '60')
      return fail(c, 429, ERROR_CODES.rateLimited, 'Too many requests')
    }
    await next()
  })
