# Components, forms, images

## Find before you build

```bash
npx xerobi-ui ls            # every component by category
npx xerobi-ui doc button    # props and variants
npx xerobi-ui ai            # usage guide
npx xerobi-ui blocks        # copyable blocks; `add <block>` installs one
```

Import from the subpath: `import { Button } from '@xerobi/ui/button'`. Check the doc for a
component's props instead of assuming shadcn or MUI names.

| Need | Use |
| --- | --- |
| Action, link that looks like a button | `button` (`render={<Link to="/x" />}`, `nativeButton={false}`) |
| Text, choice, date, phone, OTP | `form`, `input`, `select`, `combobox`, `date-picker`, `phone-input`, `input-otp` |
| Tabular data | `data-table`, `table` |
| Charts and maps | `chart`, `timeseries-chart`, `map` |
| Confirm a destructive action | `alert-dialog` |
| Edit beside the page / on a phone | `sheet` / `drawer` |
| Menu, context, command palette | `dropdown-menu`, `context-menu`, `command` |
| Transient / persistent feedback | `toast` / `alert` |
| Nothing here yet / loading | `empty-content` / `skeleton` |
| Images and uploads | `image`, `upload`, `avatar`, `lightbox` |

If nothing fits, compose existing parts in `components/`. A truly new component belongs in
`xerobi/ui`: say so and ask before adding one to an app.

## Links

Navigation blocks clone a link element with `href`. TanStack Router's `Link` ignores `href`,
so pass the `NavLink` adapter to `NavProvider` (`components/providers.tsx`). The package docs
show `<Link to="" />`, which fails the typecheck.

## Forms

Use the `form` block (TanStack Form) with a Zod schema shared with the server function. One
column, visible labels, validate on submit then on change (`revalidateLogic`), server errors
next to their field. See `features/tasks/add-task.tsx` and `xerobi-ui doc form`.

## Images

Use `image` with `ratio`, so space is reserved and nothing shifts; it lazy loads with a
placeholder. Give real `alt` text, or `alt=""` for decoration. Serve WebP at the displayed
size through Cloudflare image transformations. A lazy `image` adds its `<img>` only in the
browser once in view, so set `visibleByDefault` on the largest image above the fold and on
images search engines should find.

## Providers

`ThemeProvider`, `SettingsProvider`, `NavProvider`, motion and `Toaster` sit in
`components/providers.tsx`. `__root.tsx` sets `suppressHydrationWarning` on `<html>` and adds
the theme init script, so there is no flash of the wrong theme.
