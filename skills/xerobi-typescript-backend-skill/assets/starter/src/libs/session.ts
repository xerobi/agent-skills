import type { Context } from 'hono'
import { deleteCookie, getSignedCookie, setSignedCookie } from 'hono/cookie'

import type { AppEnv } from '../config/env'
import { ROLE_PERMISSIONS, type Role, SESSION_TTL_SECONDS } from '../constants'

export type Session = { sub: string; role: Role; exp: number }

const NAME = 'session'
// `__Host-` prefix: Secure, Path=/ and no Domain, so subdomains cannot plant it.
const options = { prefix: 'host', httpOnly: true, secure: true, sameSite: 'Lax', path: '/' } as const

export const toRole = (value: unknown): Role =>
  typeof value === 'string' && Object.hasOwn(ROLE_PERMISSIONS, value) ? (value as Role) : 'customer'

export async function startSession(c: Context<AppEnv>, sub: string, role: Role) {
  const session: Session = { sub, role, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS }
  await setSignedCookie(c, NAME, JSON.stringify(session), c.env.SESSION_SECRET, {
    ...options,
    maxAge: SESSION_TTL_SECONDS,
  })
}

/** Stateless: any instance can verify it. It cannot be revoked early, so keep the TTL short. */
export async function readSession(c: Context<AppEnv>): Promise<Session | null> {
  if (!c.env.SESSION_SECRET) return null
  const value = await getSignedCookie(c, c.env.SESSION_SECRET, NAME, 'host')
  if (!value) return null
  const session = JSON.parse(value) as Session
  return session.exp > Date.now() / 1000 ? session : null
}

export const endSession = (c: Context<AppEnv>) => deleteCookie(c, NAME, options)
