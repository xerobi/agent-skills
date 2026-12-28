# Layout guide

Never build a header or sidebar by hand. Pick the block, then fill it.

| Screen | Block | Starter file |
| --- | --- | --- |
| Public: landing, pricing, docs, blog | `layout-main` `MainLayout` | `routes/_public.tsx` |
| Signed-in app | `layout-dashboard` | `routes/_app.tsx` |
| Sign in, sign up, reset, OTP | `layout-auth-centered` or `layout-auth-split` | `routes/login.tsx` |
| 404, 403, 500, maintenance | `layout-simple` | `components/route-states.tsx` |
| Widget, popup, embed, kiosk | no shell | `routes/widget.tsx` |

Group routes under a pathless layout route (`_public`, `_app`) so the shell stays mounted
while pages change.

## Rules for every screen

- One column at 360px; add columns at `sm` 600, `md` 900, `lg` 1200, `xl` 1536.
- One `h1`, one primary action per region, landmarks in place.
- Page gutter `px-gutter-page`; spacing by role (`gap-stack-section`, `gap-stack-form`).
- Width by content: `max-w-narrow`, `max-w-form`, `max-w-prose-column`, `max-w-page`.
- No horizontal page scroll. Wide tables scroll inside their own box. `min-w-0` on flex and
  grid children.
- Build the loading state with the same boxes as the content.

## Public pages

```
header (logo, up to ~5 links, one action)
hero        one h1, one sentence, one primary button, visual in a fixed ratio box
proof       what it does: 3 items, 1 column then 3 from md
detail      alternating text and visual, each with one h2
closing     the same action as the hero
footer
```

- Text readable before JavaScript: server rendered, never hidden until an animation runs.
- Set `head` meta per route: title, description, social tags.
- Sections in `mx-auto max-w-page px-gutter-page py-space-4xl`; long text in
  `max-w-prose-column`.
- This is the one place for GSAP and Three.js ([animation.md](animation.md)).

## Dashboards

```tsx
<DashboardLayout navData={navData} slots={{ logo, headerRight }}>
  <DashboardContent className="max-lg:px-gutter-page">
    <Outlet />
  </DashboardContent>
</DashboardLayout>
```

`DashboardContent` adds side padding only from `lg`; keep the class above or phones get none.

- Page: `h1` and primary action in one row that wraps, then filters, then content.
- Overview: 3 to 4 stat cards (1, `sm` 2, `xl` 4), then charts, then a recent list. Each card
  loads and fails on its own.
- List page: search and filters in the URL, `data-table`, pagination; on a phone show the two
  or three fields that identify a row.
- Detail: facts first, related items in `tabs`. Edit in a `sheet` for a few fields, a page for
  many.
- Settings: `max-w-form`, one card per topic, each saved on its own.
- Navigation: up to about 7 items, grouped with `subheader`, one level of children.
- Quiet by default: no decorative motion.

## Auth screens

Centered for one short form; split when an illustration or product message helps (hidden on
small screens by the block). One task per screen, no app navigation, a clear way back. Keep
`returnTo` to same-origin paths only. The form itself comes from fp-auth.

## Status pages

One sentence on what happened, one action out. Do not show stack traces or internal ids.

## Tiny UI

A popup, embedded widget or side panel of roughly 280 to 480px.

- No header, sidebar or footer. One job, a title, the content, one action.
- `data-density="compact"` on the wrapper; `p-space-xs`; `max-w-narrow`.
- Show about 5 items and link to the full page.
- Inline states only: no full-page spinners or page-level dialogs.
- Same queries and mutations as the full page (`<TaskList limit={5} />`), so it stays
  optimistic.
- Targets stay at least 24px. Inputs stay 16px below `sm`.
- Size to its container, not the viewport (`@container`), when it is embedded.

## Check

360, 600, 900, 1200 and 1536; light and dark; keyboard only; reduced motion; 200% zoom; long
text; empty and error states.
