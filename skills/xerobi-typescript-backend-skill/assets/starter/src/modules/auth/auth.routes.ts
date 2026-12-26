import { endSession, startSession } from '../../libs/session'
import { createRouter } from '../../libs/router'
import { auth } from '../../middleware/auth'
import { rateLimit } from '../../middleware/rate-limit'

// Exchanges a verified identity for a cookie. Replace `auth` on POST with your
// password or OAuth check, and keep the rate limit in front of it.
export function authRoutes() {
  const router = createRouter()
  router.post('/session', auth, rateLimit('user'), async (c) => {
    await startSession(c, c.get('userId'), c.get('role'))
    return c.body(null, 204)
  })
  router.delete('/session', auth, (c) => {
    endSession(c)
    return c.body(null, 204)
  })
  return router
}
