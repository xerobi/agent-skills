# Sessions, cookies, CSRF and RBAC

Code: `libs/session.ts`, `middleware/auth.ts`, `middleware/rbac.ts`.

## Secure cookie

`__Host-` prefix, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age`, signed with
`SESSION_SECRET` (32+ random bytes, `cf workers secrets update`).

- Signed is not encrypted. Put only an id, role and expiry in it, and check the expiry on
  the server.
- The starter session is stateless, so any instance can verify it, but it **cannot be
  revoked early** and a role change applies at next login. If you need logout everywhere
  or instant demotion, keep sessions in the database and look them up per request.
- `SameSite=Lax` needs the frontend and API on the same site (`app.example.com` and
  `api.example.com`). The client sends `credentials: 'include'`.
- **CSRF:** cookie-authenticated writes require an `Origin` that is the API itself or in
  `ALLOWED_ORIGINS`. Bearer requests are not affected, because browsers do not add that
  header by themselves. `GET` must never change data.

`POST /auth/session` in the starter trusts the service token. Put your real password or
OAuth check there; do not write your own password hashing.

## RBAC

```ts
ROLE_PERMISSIONS = { admin: ['orders:create', 'orders:read', 'products:write'], customer: [...] }
router.post('/:id/restock', auth, requirePermission('products:write'), ...)
```

- Check permissions, not role names. Deny by default: an unknown role is `customer`.
- The role comes from the server (session or database), never from the request body,
  query or a header the client can set.
- A role is not ownership: still filter by `userId` or tenant in the query.
- Test each protected route with no credentials (401) and the wrong role (403).
