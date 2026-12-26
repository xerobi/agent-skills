# Dependencies

## Version rule

Use the newest **stable** release (the npm `latest` tag). No `alpha`, `beta`, `rc` or
`canary` unless the user asks. Read the changelog before crossing a major, or a minor on
a `0.x` package, and run the tests after every upgrade.

```sh
node <skill>/scripts/check-deps.mjs .   # outdated, deprecated, stale packages
npm audit                               # or bun audit, pnpm audit
```

## Before adding a package

1. Does Hono, Web Crypto or a Cloudflare binding already do it?
2. Not deprecated, and not renamed. Example: `@cloudflare/vitest-pool-workers` is now
   `@cloudflare/vitest-plugin`.
3. Released in roughly the last 12 months, with an active repository. Small finished
   libraries can be an exception: say why.
4. Runs on Workers (no native addons, no Node-only APIs beyond `nodejs_compat`).
5. Name checked letter by letter against the official docs, to avoid typosquats.
6. Licence is compatible, and the dependency tree is modest.

If a current dependency is abandoned or deprecated, propose the replacement. Do not swap
it silently.

## Supply chain

- Commit the lockfile; install in CI with `npm ci` or `--frozen-lockfile`.
- Review lifecycle scripts before trusting a new package.
- Optional cooldown so a hijacked release is not installed within hours. Units differ:
  npm 11.10+ `min-release-age` (days), pnpm `minimumReleaseAge` (minutes), Bun
  `[install] minimumReleaseAge` (seconds). Urgent security fixes and `@xerobi/*` may
  need an exemption. This is the user's call, since it delays "latest".
