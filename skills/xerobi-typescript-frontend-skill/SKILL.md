---
name: xerobi-typescript-frontend-skill
description: Build and review Xerobi frontends with TanStack Start, TanStack Query (caching and optimistic UI), React, @xerobi/ui and Xerobi design tokens, @xerobi/fp-auth, motion/react, GSAP and Three.js, on Cloudflare. Gives layout guides for public pages, dashboards, auth, status pages and tiny UIs. Use whenever the user creates, styles, animates, debugs or reviews a web frontend, page, screen, dashboard, landing page, widget, form, list or data-fetching code in a Xerobi project, even if they only say "make the UI" and name no library.
license: MIT
metadata:
  author: xerobi-labs
  version: "1.0.0"
---

# Xerobi TypeScript Frontend

Interfaces that respond the moment a person acts, built only from the Xerobi design system,
delivered in one complete pass: layout, data, states, accessibility and tests together.

## Read first

1. **Design:** [xerobi-design.md](references/xerobi-design.md) is the only source of tokens,
   colour, type, spacing, components and accessibility rules. Read it before writing any UI.
   If the `xerobi-design` skill or `node_modules/@xerobi/ui/skills/xerobi-design` is newer,
   use that.
2. **The project:** `package.json`, `src/routes`, `components/providers.tsx`, open contracts.
3. **Only the references the task touches:**

| When the task involves | Read |
| --- | --- |
| Planning and delivering work | [workflow.md](references/workflow.md) |
| Any write by a user | [optimistic-ui.md](references/optimistic-ui.md) |
| Fetching, caching, loaders, lists, search | [data-and-caching.md](references/data-and-caching.md) |
| Choosing components, forms, images | [components.md](references/components.md) |
| Any new screen | [layouts.md](references/layouts.md) |
| motion/react, GSAP, Three.js | [animation.md](references/animation.md) |
| Login, sessions, protected pages | [auth.md](references/auth.md) |
| Files, naming, monorepo | [structure.md](references/structure.md) |
| New project, commands, tests, checks | [tooling.md](references/tooling.md) |

## Stack

TanStack Start (React, Vite, Cloudflare via `cf`), TanStack Query, `@xerobi/ui` and
`@xerobi/tokens`, Tailwind CSS v4, Zod, Lucide, `@xerobi/fp-auth`, `motion`, GSAP, Three.js
with `@react-three/fiber`, Vitest.

## Non-negotiable rules

1. **Our components only.** Use `@xerobi/ui`. Check `xerobi-ui ls` and `xerobi-ui doc <name>`
   before writing markup. No other UI library, no hand-built button, input, dialog or toast.
2. **Tokens only.** No hex values, arbitrary values, numeric spacing steps or Tailwind palette
   colours. `ui:audit` must pass.
3. **Optimistic by default.** Every write a person triggers shows its result at once, undoes
   only its own change on failure and says so. The exceptions are listed in
   [optimistic-ui.md](references/optimistic-ui.md).
4. **Server data lives in TanStack Query**, never copied into `useState` or a global store.
   One `QueryClient` per request.
5. **Server functions are public endpoints.** Each validates input and checks the session. A
   route guard protects nothing on the server.
6. **Auth is `@xerobi/fp-auth`.** Load its skill and follow it. If the skill or package is not
   available, keep the seam in `libs/auth.ts` and ask. Do not guess its API or build auth.
7. **Every screen has loading, empty, error and success states.**
8. **Works at 360px**, in light and dark, by keyboard, and with reduced motion.

If a request conflicts with a design rule, say which rule, then follow the request.

## Workflow

**Contract first, then batches.** For anything beyond a question or a tiny edit, follow
[workflow.md](references/workflow.md).

1. New project: run `scripts/scaffold.mjs` ([tooling.md](references/tooling.md)). Existing
   project: follow its conventions and change only what the task needs.
2. Pick the layout for each screen from [layouts.md](references/layouts.md).
3. For each screen, decide the queries, and for each write whether it is optimistic.
4. Build with components, then states, then motion.
5. Verify: typecheck, tests, `ui:audit`, then look at it in a browser at 360px and 1280px and
   force one write to fail. Report what you could not verify.

## Do not

- Write the previous cache back on error (it erases other writes that landed meanwhile).
- Disable a control while its optimistic write is in flight, or cover the page with a spinner.
- Create a `QueryClient` at module level.
- Put a secret in a `VITE_` variable or any file the browser imports.
- Animate app screens for decoration.
