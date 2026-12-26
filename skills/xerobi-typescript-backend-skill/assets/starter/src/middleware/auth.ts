import { bearerAuth } from 'hono/bearer-auth'
import { timingSafeEqual } from 'hono/utils/buffer'

import type { AppEnv } from '../config/env'

export const auth = bearerAuth<AppEnv>({
  verifyToken: async (token, c) => {
    if (!c.env.API_TOKEN || !(await timingSafeEqual(token, c.env.API_TOKEN))) return false
    c.set('userId', c.env.API_USER_ID)
    return true
  },
})
