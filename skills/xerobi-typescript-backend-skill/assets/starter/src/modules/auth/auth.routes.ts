import { createRoute } from '@hono/zod-openapi'

import { errors, header, signedIn } from '../../libs/openapi'
import { createRouter } from '../../libs/router'
import { endSession, startSession } from '../../libs/session'
import { auth } from '../../middleware/auth'
import { rateLimit } from '../../middleware/rate-limit'

// Exchanges a verified identity for a cookie. Replace `auth` on POST with your
// password or OAuth check, and keep the rate limit in front of it.
const signIn = createRoute({
  method: 'post',
  path: '/session',
  tags: ['Auth'],
  operationId: 'createSession',
  summary: 'Start a browser session',
  description: 'Sets a signed `__Host-session` cookie that lasts one hour. It cannot be revoked early.',
  security: signedIn,
  middleware: [auth, rateLimit('user')] as const,
  responses: {
    204: { description: 'Session started', headers: { 'set-cookie': header('The session cookie') } },
    ...errors(401, 403),
  },
})

const signOut = createRoute({
  method: 'delete',
  path: '/session',
  tags: ['Auth'],
  operationId: 'deleteSession',
  summary: 'End the browser session',
  description: 'Clears the cookie in this browser.',
  security: signedIn,
  middleware: [auth] as const,
  responses: {
    204: { description: 'Cookie cleared', headers: { 'set-cookie': header('An expired cookie') } },
    ...errors(401, 403),
  },
})

export function authRoutes() {
  return createRouter()
    .openapi(signIn, async (c) => {
      await startSession(c, c.get('userId'), c.get('role'))
      return c.body(null, 204)
    })
    .openapi(signOut, (c) => {
      endSession(c)
      return c.body(null, 204)
    })
}
