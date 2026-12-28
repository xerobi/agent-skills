# Authentication

Authentication is `@xerobi/fp-auth`, a private package with its own skill.

1. Load the fp-auth skill and follow it. It wins over this file on anything about its API.
2. If it is not installed or you cannot find it, ask for it. Install needs access to the
   private registry. Do not guess functions, and do not write password, token or session code.
3. Connect it in one place, `src/libs/auth.ts`, by implementing `AuthAdapter`
   (`getSession`, `signIn`, `signOut`). The rest of the app imports only `auth`.

Until then `getSession` returns `null`: protected pages open in development only, and
production redirects to `/login`.

## Around it

- `_app.tsx` `beforeLoad` redirects signed-out visitors. This is convenience only.
- Every private server function uses `.middleware([requireSession])`, then checks that the
  record belongs to that user. Role checks happen on the server; hiding a button is not one.
- Session cookies are `HttpOnly`, `Secure`, `SameSite`; never keep tokens in `localStorage`.
- `start.ts` keeps CSRF protection on server functions. Do not remove it.
- On sign out: `queryClient.clear()`, then navigate.
- `returnTo` accepts same-origin paths only.
- A 401 during an optimistic write rolls back like any error, then sends the person to sign in.
