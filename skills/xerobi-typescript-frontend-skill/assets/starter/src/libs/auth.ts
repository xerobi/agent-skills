/**
 * The only place the app touches authentication. Fill it with `@xerobi/fp-auth` by
 * following the fp-auth skill. Do not guess that package's API and do not hand-roll auth.
 * Until then every visitor is anonymous and protected routes are open in development only.
 */
export type Session = { userId: string; name: string; roles: string[] } | null

export type AuthAdapter = {
  /** Must work during SSR and in the browser. */
  getSession: () => Promise<Session>
  signIn: (returnTo: string) => Promise<void>
  signOut: () => Promise<void>
}

const notConfigured = async () => {
  throw new Error('Auth is not configured: connect @xerobi/fp-auth in src/libs/auth.ts')
}

export const auth: AuthAdapter = {
  getSession: async () => null,
  signIn: notConfigured,
  signOut: notConfigured,
}
