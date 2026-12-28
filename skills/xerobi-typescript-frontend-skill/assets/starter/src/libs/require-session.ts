import { createMiddleware } from '@tanstack/react-start'
import { env } from '#/config/env'
import { auth } from './auth'

/** Route guards do not protect server functions, so each private one uses this. */
export const requireSession = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const session = await auth.getSession()
  if (!session && !env.isDev) throw new Error('unauthorized')
  return next({ context: { session } })
})
