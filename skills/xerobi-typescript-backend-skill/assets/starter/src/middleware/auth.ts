import { createMiddleware } from 'hono/factory'
import { timingSafeEqual } from 'hono/utils/buffer'

import { allowedOrigins, type AppEnv } from '../config/env'
import { ERROR_CODES } from '../constants'
import { fail } from '../libs/errors'
import { readSession, toRole } from '../libs/session'

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS']

/** Bearer token for services, signed session cookie for browsers. */
export const auth = createMiddleware<AppEnv>(async (c, next) => {
  const unauthorized = () => fail(c, 401, ERROR_CODES.unauthorized, 'Missing or invalid credentials')
  const header = c.req.header('authorization')

  if (header) {
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!token || !c.env.API_TOKEN || !(await timingSafeEqual(token, c.env.API_TOKEN))) {
      return unauthorized()
    }
    c.set('userId', c.env.API_USER_ID)
    c.set('role', toRole(c.env.API_ROLE))
    return next()
  }

  const session = await readSession(c)
  if (!session) return unauthorized()
  // CSRF: the browser sends the cookie by itself, so a write must come from a known origin.
  if (!SAFE_METHODS.includes(c.req.method)) {
    const origin = c.req.header('origin') ?? ''
    const own = new URL(c.req.url).origin
    if (origin !== own && !allowedOrigins(c.env.ALLOWED_ORIGINS).includes(origin)) {
      return fail(c, 403, ERROR_CODES.forbidden, 'Origin not allowed')
    }
  }
  c.set('userId', session.sub)
  c.set('role', toRole(session.role))
  return next()
})
