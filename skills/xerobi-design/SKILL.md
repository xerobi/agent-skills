---

name: xerobi-design
description: "Xerobi product design guidance. Use when designing, implementing or reviewing interfaces built with @xerobi/ui: colour, typography, spacing and sizing, layout, elevation and motion, icons, components, forms, content, accessibility (WCAG 2.2 AA), tokens and tests."
---

# Xerobi design

Apply these rules when designing, implementing or reviewing Xerobi product interfaces. Follow the examples marked Good and avoid the ones marked Avoid. When a rule conflicts with a user's explicit request, say so and follow the request.

Use `xerobi-ui doc <component>` for a component's props and variants, and `xerobi-ui ai` for the full usage guide. The values in these rules come from `@xerobi/tokens`; if a value here and the tokens disagree, the tokens win.

Where to look: Foundations (tokens, density, platforms), Colour (roles, status contrast, brand, dark mode, states, charts), Typography, Spacing and sizing, Layout (breakpoints, reflow, layers, RTL), Elevation and motion, Iconography, Actions, Choosing components (overlays, inputs, navigation, data display), Feedback and states, Forms, Content, Accessibility, Dialogs and overlays, Testing and review. Run the `design-qa` checklist before calling a UI done.

## Foundations

### `tokens-mandatory` Always use tokens

Tokens are mandatory. Take every colour, spacing, size, radius, shadow, border, layer, duration and layout dimension from `@xerobi/tokens`. Never skip a token, hardcode a value or use an arbitrary one (`p-[13px]`, `#fff`, `z-[99]`) unless the user explicitly says to or approves it for that case. If no token fits, stop and ask: propose a new token or the nearest existing one, and wait. Do not decide this yourself, and do not treat time pressure or an existing violation nearby as approval.

**Good**

```tsx
;<div className="gap-stack-form rounded-md border border-border-subtle bg-card p-inset-card" />
```

**Avoid**

```tsx
;<div className="gap-[14px] rounded-[10px] border border-[#ddd] bg-white p-5" />
```

### `use-our-components` Use Xerobi components; build a new one only when none exists

Every interface element comes from `@xerobi/ui`: buttons, inputs, selects, dialogs, toasts, badges, empty states, progress, forms and layout blocks. Do not hand-write a `<button>`, `<input>`, `<select>`, `<textarea>`, a styled badge or a custom toast, and do not copy a component from shadcn, MUI or another library into a product. Look first (`xerobi-ui list`, `xerobi-ui doc <component>`, the docs site). If nothing fits, compose existing components before writing a new one. Only when there is genuinely no component, make a new one: build it from tokens and existing parts, reuse `lib/control-styles` for anything that takes text input, add a demo, add it to the registry (`packages/registry/src/meta.mjs`), and run `bun run --cwd packages/ui audit`. Do not add a second component for something that already exists; extend the existing one. When you replace a component, remove the old one and update every use in the same change, so there is only ever one.

**Good**

```tsx
<Field.Text name="email" label="Email" />
<Badge variant="soft" color="success">Active</Badge>
<EmptyContent title="No projects yet" />
```

**Avoid**

```tsx
<input className="rounded border px-3" />
<span className="rounded bg-green-100 px-2 text-xs">Active</span>
<div className="text-center text-gray-500">No projects yet</div>
```

### `token-values` Take every value from the tokens

Colour, spacing, sizes, radius, shadow, z-index and duration come from `@xerobi/tokens` through Tailwind utilities or CSS variables. No hex values, no numeric z-index, no numeric spacing steps (`p-4`), no arbitrary radii or durations.

**Good**

```tsx
;<div className="rounded-md bg-card p-space-md text-text-primary z-modal" />
```

**Avoid**

```tsx
;<div className="rounded-[7px] bg-[#1a1a1a] p-[13px] text-[#fff] z-[1300]" />
```

### `density` Let density scale spacing

Spacing tokens follow `data-density` (`compact` 0.75, `comfortable` 1, `spacious` 1.25) on the root or any wrapper. Use `space-*` steps and roles for padding, margin and gap so a dense table or panel can opt in with `data-density="compact"`. Numeric Tailwind steps ignore density.

**Good**

```tsx
;<section data-density="compact" className="flex flex-col gap-stack-form p-inset-card">
  ...
</section>
```

**Avoid**

```tsx
;<section className="flex flex-col gap-2 p-3">...</section>
```

### `platform-outputs` Tokens exist on every platform, so use the same names

Web uses Tailwind utilities or CSS variables (`var(--space-md)`). React Native uses `createNativeTheme({ brand, mode })` from `@xerobi/tokens/native` (`theme.space.md`, `theme.text.body1`, `theme.shadow.card`). Flutter uses `XerobiSpace`, `XerobiRadius` and `XerobiLightColors` from `packages/tokens/flutter/xerobi_tokens`. Never copy a value from the web into a native screen; take the token, so a brand or density change reaches every platform.

**Good**

```tsx
const theme = createNativeTheme({ brand: "#1A73E8", mode: "light" })
<View style={{ padding: theme.space.md, borderRadius: theme.radius.md }} />
```

**Avoid**

```tsx
;<View style={{ padding: 16, borderRadius: 8, backgroundColor: '#1A73E8' }} />
```

## Colour

### `colour-roles` Pick colour by role, not by shade

Choose the role first, then use its utility. Every role has a light and a dark value, so a role-based class works in both modes without a `dark:` override.

| Role               | Utilities                                                                                                 | Use for                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Page background    | `bg-background`                                                                                           | The page behind everything (white light, `#141A21` dark)               |
| Surface            | `bg-card`, `bg-popover`                                                                                   | Cards, panels, menus, dialogs (white light, `#1C252E` dark)            |
| Quiet fill         | `bg-muted` (same as `bg-neutral`)                                                                         | Table headers, code blocks, wells, skeleton areas                      |
| Text               | `text-text-primary`, `text-text-secondary`, `text-text-disabled`                                          | Body and headings, supporting text, disabled only                      |
| Brand              | `bg-primary` + `text-primary-foreground`, `text-primary-dark`, `bg-primary-lighter`                       | The one emphasised action, links, selection                            |
| Interaction layers | `bg-action-hover`, `bg-action-selected`, `bg-action-focus`, `bg-action-disabled-bg`                       | Hover, selected, focus and disabled fills (8, 16, 24, 24 percent grey) |
| Lines              | `border-border`, `border-border-subtle`, `border-border-strong`, `border-divider`                         | Edges and separators                                                   |
| Status             | `info`, `success`, `warning`, `error` (each with `-lighter`, `-light`, `-dark`, `-darker`, `-foreground`) | Meaning only, see `status-colour-meaning`                              |
| Neutral ramp       | `grey-50` to `grey-900`                                                                                   | Only inside a token-defined component; prefer the roles above          |
| Secondary brand    | `brand-secondary` and its `-lighter`, `-light`, `-dark`, `-darker`, `-foreground`                         | A second accent where a product needs one                              |

`text-muted-foreground` and `text-text-secondary` resolve to the same value; use `text-text-*` for text and `bg-muted` for fills so the intent is clear.

**Good**

```tsx
;<section className="rounded-lg border border-border-subtle bg-card p-inset-card">
  <h3 className="text-subtitle1 text-text-primary">Usage</h3>
  <p className="text-body2 text-text-secondary">12,480 requests this month</p>
</section>
```

**Avoid**

```tsx
;<section className="rounded-lg border border-grey-200 bg-grey-100 p-4 dark:bg-grey-800">
  <h3 className="text-grey-900 dark:text-white">Usage</h3>
</section>
```

### `brand-is-primary` Rebrand through the primary colour only

A product changes `primary`; shades and contrast text are derived. Never hard-code a product colour in a component.

**Good**

```tsx
;<ThemeProvider brandColor="#7635DC">{children}</ThemeProvider>
```

**Avoid**

```tsx
;<Button className="bg-[#7635DC] hover:bg-[#5e2bb0]">Save</Button>
```

### `no-default-palette` Never use Tailwind's default colour ramps

`bg-blue-500`, `text-gray-700` and similar bypass the brand and break in dark mode. Use the semantic names: `primary`, `secondary`, `info`, `success`, `warning`, `error`, `grey`, and the text and background roles.

**Good**

```tsx
;<span className="text-text-secondary">Last synced 2 minutes ago</span>
```

**Avoid**

```tsx
;<span className="text-gray-500">Last synced 2 minutes ago</span>
```

### `status-colour-meaning` Reserve status colours for status

`success`, `warning`, `error` and `info` carry meaning. Do not use them for decoration, categories or emphasis. Use `primary` for emphasis and `grey` for neutral.

**Good**

```tsx
;<Badge variant="soft" color="success">
  Active
</Badge>
```

**Avoid**

```tsx
;<Badge variant="soft" color="success">
  Premium plan
</Badge>
```

### `status-contrast` Check contrast before putting text on a status colour

Contrast against white (light) or `#1C252E` paper (dark), measured with the WCAG formula. Body text needs 4.5:1, large text and UI parts 3:1.

| Status  | Filled: white on main           | Text on white: `-dark` | Text on white: `-darker` | Soft: `-dark` on 16% main | Dark mode: `-light` on paper |
| ------- | ------------------------------- | ---------------------- | ------------------------ | ------------------------- | ---------------------------- |
| info    | 2.37 fail                       | 5.79 pass              | 12.02                    | 5.01 pass                 | 11.54                        |
| success | 2.28 fail                       | 4.22 fail              | 7.76                     | 3.69 fail                 | 10.54                        |
| warning | 1.90 fail (use dark text, 8.18) | 4.00 fail              | 8.13                     | 3.61 fail                 | 11.13                        |
| error   | 3.17 fails text                 | 6.56 pass              | 11.18                    | 5.43 pass                 | 8.48                         |

Rules that follow from the numbers:

- Filled `info` and `success` buttons and badges fail even for large text. Use `variant="soft"` or an outlined style; for filled `warning` use its dark `-foreground`. Filled `error` (3.17:1) passes only for large text (24px, or 18.66px bold) and icons, so it is wrong for normal button labels; use `variant="destructive"` (the soft style) or an outlined `error` button instead.
- Soft `success` and `warning` pass 3:1 but not 4.5:1, so keep their text short, never use them for long text, and pair them with an icon.
- For small status text on a light background use `text-info-dark`, `text-error-dark`, `text-success-darker`, `text-warning-darker`. In dark mode use the `-light` shade.
- `Alert` already uses `-darker` text on `-lighter` (7:1 or better). Prefer `Alert` over hand-built banners.
- `text-error` (main, 3.17:1) is below 4.5:1. The library's own error messages (`HelperText` and the form fields) use `text-error-dark dark:text-error-light`; do the same in your own error text.

**Good**

```tsx
<p className="text-caption text-error-dark dark:text-error-light">Use 3 to 32 characters.</p>
<Badge variant="soft" color="success">Active</Badge>
```

**Avoid**

```tsx
<p className="text-caption text-error">Use 3 to 32 characters.</p>
<Badge variant="filled" color="info">Beta</Badge>
```

### `text-on-brand` Use the contrast token on primary, and check custom brands

Text on `bg-primary` is `text-primary-foreground`; `ThemeProvider` picks white or `#1C252E`, whichever has the higher WCAG ratio, so never hard-code white. At the default `#1A73E8` white is 4.51:1. A brand colour can still land under 4.5:1 with either choice (`#078DEE` gives 4.47:1 with dark text, `#FF3030` gives 4.22:1), so when you set or approve a brand colour, check the ratio of `--brand-primary-contrast` on it and the focus ring against the page.

Brand colour as text or an icon on a surface (links, active nav) follows the same rule: use `text-primary-dark` in light mode and `text-primary-light` in dark mode, as the soft button does, instead of `text-primary` unless you checked the brand reaches 4.5:1.

**Good**

```tsx
<a className="text-primary-dark underline dark:text-primary-light" href="/docs">Read the docs</a>
<Button>Save changes</Button>
```

**Avoid**

```tsx
<a className="text-primary" href="/docs">Read the docs</a>
<Button className="text-white">Save changes</Button>
```

### `surface-hierarchy` Build depth from surface, border and elevation, in that order

Stack surfaces as `bg-background` (page), then `bg-card` (panel), then `bg-muted` (well inside a panel). In dark mode the page is darker than the card, so depth is visible without shadow. Separate neighbours with `border-border-subtle` first; add elevation only for things that float. Do not nest more than two card levels, and do not put a card directly inside a card; use a `Separator` or `bg-muted` section instead.

**Good**

```tsx
;<Card>
  <CardContent className="flex flex-col gap-stack-form">
    <div className="rounded-md bg-muted p-inset-card">Billing summary</div>
  </CardContent>
</Card>
```

**Avoid**

```tsx
;<Card>
  <Card>
    <Card>...</Card>
  </Card>
</Card>
```

### `dark-mode-surfaces` Use the border and shadow tokens so dark mode works

Dark mode draws shadows stronger and adds a 1px ring, so use the elevation tokens (`shadow-z8`, `--elev-z8`) and never write your own `box-shadow` colour. Borders are `border-border` (default), `border-border-subtle` (quiet separators inside a surface) and `border-border-strong` (inputs and emphasis). Do not use `border-black/10` or `border-white/10`.

**Good**

```tsx
;<div className="border border-border-subtle shadow-z8" />
```

**Avoid**

```tsx
;<div className="border border-black/10 shadow-[0_8px_24px_rgba(0,0,0,.2)]" />
```

### `state-layers` Show interaction state with the state tokens

States are a translucent grey layer on the element: hover 8%, selected 16%, focus 24%, disabled fill 24% with 48% content. Use `hover:bg-action-hover`, `data-selected:bg-action-selected`, `bg-action-disabled-bg` and `text-action-disabled`. Do not darken by hand (`hover:bg-grey-100`) and do not change the opacity of a whole disabled control to guess at the state.

Show every state a control can have: rest, hover, focus-visible, pressed, selected, disabled, loading, error. A disabled control must still be understandable, so say why next to it when the reason is not obvious.

**Good**

```tsx
;<li className="rounded-md px-inset-control-md py-space-xs hover:bg-action-hover data-selected:bg-action-selected" />
```

**Avoid**

```tsx
;<li className="px-3 py-2 hover:bg-gray-100 data-[selected]:bg-gray-200 opacity-50" />
```

### `data-colour` Colour data from the chart palette

Charts use Apache ECharts through `Chart` and `TimeseriesChart`. They draw to canvas, where CSS variables do not resolve, so colours are concrete values from `ChartPalette`, and you pass the mode yourself (`isDarkMode={resolvedMode === "dark"}` from `useTheme()`). The first categorical colour is the default brand token, so in a rebranded product pass `useTheme().brand` as the brand series colour. Take series colours from `ChartPalette.categorical(index, dark)` (order: brand, warning, secondary, info, success, error) and meaning from `ChartPalette.semantic("Attention" | "Warning" | "Success" | "Neutral" | "Disabled", dark)`. Show at most six series; group or filter beyond that. Do not rely on hue alone to separate series: add direct labels, a legend, markers or dash patterns. Do not use a semantic colour for a series that is only a category when the chart also shows pass or fail. Heat and choropleth scales use the map scale tokens (`--map-scale-from`, `--map-scale-via`, `--map-scale-to`). Give every chart a text alternative (a summary or a data table).

**Good**

```tsx
const data = [{ name: 'Requests', data: series, color: ChartPalette.categorical(0, dark) }]
```

**Avoid**

```tsx
const data = [{ name: 'Requests', data: series, color: '#00A76F' }]
```

## Typography

### `type-roles` Use type roles, not font sizes

Fonts: Public Sans Variable (`font-sans`) for interface and body text; Barlow (`font-heading`) only for `text-h1` to `text-h3`, which apply it themselves. Roles set size, weight and line height together:

| Role                               | Weight | Size                           | Use                                               |
| ---------------------------------- | ------ | ------------------------------ | ------------------------------------------------- |
| `text-h1`                          | 800    | 40, 52, 58, 64px by breakpoint | Hero and marketing titles                         |
| `text-h2`                          | 800    | 32, 40, 44, 48px               | Section titles on marketing pages                 |
| `text-h3`                          | 700    | 24, 26, 30, 32px               | Page titles in apps                               |
| `text-h4`                          | 700    | 20, 24px                       | Major panel titles                                |
| `text-h5`                          | 700    | 18, 19px                       | Subsections                                       |
| `text-h6`                          | 600    | 17, 18px                       | Card and dialog titles                            |
| `text-subtitle1`, `text-subtitle2` | 600    | 16, 14px                       | Emphasised labels, list titles                    |
| `text-body1`                       | 400    | 16px                           | Reading text                                      |
| `text-body2`                       | 400    | 14px                           | Interface text (default)                          |
| `text-small`                       | 400    | 13px                           | Dense secondary text                              |
| `text-caption`                     | 400    | 12px                           | Helper text, timestamps, metadata                 |
| `text-overline`                    | 700    | 12px, uppercase                | Short labels above a heading (the only uppercase) |
| `text-button`                      | 700    | 14px                           | Buttons (the library applies it)                  |
| `text-input`                       | 400    | 16px below `sm`, 15px above    | Text fields (the library applies it)              |

Do not set `text-[15px]`, stack `text-sm font-semibold` by hand, or go below `text-caption` (12px). Never set a font weight outside the roles, and do not add letter spacing.

**Good**

```tsx
<h2 className="text-h6">API tokens</h2>
<p className="text-body2 text-text-secondary">Production tokens expire in 30 days.</p>
```

**Avoid**

```tsx
<h2 className="text-[17px] font-semibold">API tokens</h2>
<p className="text-sm text-gray-500">Production tokens expire in 30 days.</p>
```

### `heading-hierarchy` Keep one h1 and do not skip levels; style is separate from level

Each page has one `h1`, sections use `h2`, their parts `h3`, and so on, without jumping. Choose the element for structure and the `text-*` role for appearance, so a small heading can still be an `h2`. Barlow (`font-heading`) is applied by `text-h1` to `text-h3` only; do not set `font-heading` elsewhere.

**Good**

```tsx
<h1 className="text-h3">Billing</h1>
<h2 className="text-subtitle1">Payment methods</h2>
```

**Avoid**

```tsx
<h1 className="text-h3">Billing</h1>
<h4 className="text-subtitle1">Payment methods</h4>
```

### `line-length` Limit reading text to a readable measure

Paragraphs wider than about 75 characters are hard to read. Wrap running text in `max-w-prose-column` (720px), forms in `max-w-form` (640px), narrow panels in `max-w-narrow` (480px) and whole pages in `max-w-page` (1280px). Never let body copy span a wide desktop screen.

**Good**

```tsx
;<article className="mx-auto max-w-prose-column px-gutter-page">
  <p className="text-body1">...</p>
</article>
```

**Avoid**

```tsx
;<article className="w-full">
  <p className="text-body1">...</p>
</article>
```

### `text-overflow` Truncate deliberately and keep the full text reachable

Use `truncate` (one line) or `line-clamp-2` or `line-clamp-3` for cards and lists, and put `min-w-0` on flex children so truncation works. Do not truncate anything the user must read to act (errors, prices, names in a confirmation). A truncated label needs the full text in a tooltip or on the detail view, and numbers in tables use `tabular-nums` and right alignment.

**Good**

```tsx
;<div className="flex min-w-0 items-center gap-inline-icon">
  <span className="truncate text-body2" title={project.name}>
    {project.name}
  </span>
</div>
```

**Avoid**

```tsx
;<div className="flex items-center">
  <span className="overflow-hidden whitespace-nowrap">{project.name}</span>
</div>
```

### `inline-code` Keep inline code one step smaller

Inline monospaced text sits at `text-caption` size inside body text so it does not look heavier than its surroundings.

**Good**

```tsx
;<p className="text-body2">
  Run <code className="text-caption">xerobi-ui init</code> first.
</p>
```

**Avoid**

```tsx
;<p className="text-body2">
  Run <code className="text-body1">xerobi-ui init</code> first.
</p>
```

## Spacing and sizing

### `spacing-scale` Space with the named scale

Padding, margin and gap use `space-*` steps: `4xs` 2px, `3xs` 4, `2xs` 6, `xs` 8, `sm` 12, `md` 16, `lg` 20, `xl` 24, `2xl` 32, `3xl` 40, `4xl` 48, `5xl` 64, `6xl` 80, `7xl` 96. Never write the numeric Tailwind step (`p-4`) or an arbitrary value (`p-[13px]`). Steps off the scale (`2.5`, `3.5`, `7`, `9`) do not exist; pick the nearest step. `0` stays `0`. The same names exist in CSS (`var(--space-md)`), React Native (`theme.space.md`) and Flutter (`XerobiSpace.md`).

**Good**

```tsx
;<div className="flex flex-col gap-space-sm p-space-md" />
```

**Avoid**

```tsx
<div className="flex flex-col gap-3 p-4" />
<div className="p-[13px]" />
```

### `spacing-roles` Prefer a spacing role when one fits

A role names a pattern, so changing the role changes every place that uses it. Padding: `p-inset-card`, `p-inset-dialog`, `p-inset-popover`, `px-inset-control-sm|md|lg`. Gaps: `gap-stack-field` (label, control, help), `gap-stack-form` (between fields), `gap-stack-section`, `gap-stack-page`, `gap-inline-icon` (icon and label), `gap-inline-actions` (buttons in a row). Page padding: `px-gutter-page`. Use a plain `space-*` step when no role fits.

**Good**

```tsx
;<form className="flex flex-col gap-stack-form">
  <section className="flex flex-col gap-stack-field" />
</form>
```

**Avoid**

```tsx
;<form className="flex flex-col gap-space-md">
  <section className="flex flex-col gap-space-2xs" />
</form>
```

### `proximity` Group by distance: closer means more related

Use the stack roles from tight to loose so layout shows structure: `gap-stack-field` (label, control, help) is smaller than `gap-stack-form` (between fields), which is smaller than `gap-stack-section`, which is smaller than `gap-stack-page`. Do not use one gap everywhere, and never put the same space between a label and its field as between two fields.

**Good**

```tsx
;<form className="flex flex-col gap-stack-section">
  <fieldset className="flex flex-col gap-stack-form">
    <div className="flex flex-col gap-stack-field">
      <FormLabel>Name</FormLabel>
      <Input />
    </div>
  </fieldset>
</form>
```

**Avoid**

```tsx
;<form className="flex flex-col gap-space-md">
  <FormLabel>Name</FormLabel>
  <Input />
  <FormLabel>Email</FormLabel>
  <Input />
</form>
```

### `control-and-icon-size` Size controls and icons with tokens

Control heights are `h-control-xs` (24), `h-control-sm` (30), `h-control-md` (36), `h-control-lg` (48); square ones use `size-control-*`. Icons are `size-icon-xs` (14), `sm` (16), `md` (18), `lg` (20), `xl` (24). Do not use `h-9`, `size-4` or `h-10` for a control or icon. Content width limits use `max-w-narrow` (480), `max-w-form` (640), `max-w-prose-column` (720) and `max-w-page` (1280).

**Good**

```tsx
<input className="h-control-md px-inset-control-md" />
<SearchIcon className="size-icon-sm" />
```

**Avoid**

```tsx
<input className="h-10 px-3.5" />
<SearchIcon className="size-4" />
```

### `radius-scale` Use the radius scale

Steps: `rounded-xs` 4px, `sm` 6, `md` 8 (the default for controls and cards), `lg` 10, `xl` 12, `2xl` 16, `3xl` 20, `4xl` 24, plus `rounded-full` for avatars, pills and dots. As a guide, tiny parts (checkbox, kbd) use `xs`, small buttons and chips `sm`, inputs and buttons `md`, cards and panels `md` to `xl`, dialogs, sheets and large media `2xl` or more. Nested elements use a smaller step than their container so corners stay concentric (inner radius is about the outer radius minus the padding between them). Do not mix several radii in one row of controls, and do not write `rounded-[10px]`.

**Good**

```tsx
;<Card className="rounded-xl p-space-xs">
  <div className="rounded-md" />
</Card>
```

**Avoid**

```tsx
;<Card className="rounded-[10px] p-4">
  <div className="rounded-[10px]" />
</Card>
```

### `borders` Use token border widths and keep borders quiet

Widths are `hairline` 0.5px, `thin` 1px (default `border`) and `thick` 2px, and the focus ring is 3px with a 2px offset. Use 1px borders on cards, inputs and dividers. Use `border-2` only to show selection or an active choice, and pair it with `border-primary` or `border-error`, never a grey. Borders are deliberately light (`border-subtle` is about 1.1:1, `border-strong` about 1.3:1 on white), so they separate but do not identify state on their own.

**Good**

```tsx
;<label className="rounded-md border border-border-strong p-inset-card has-[:checked]:border-2 has-[:checked]:border-primary" />
```

**Avoid**

```tsx
;<label className="rounded-md border border-[1.5px] border-[#ccc]" />
```

## Layout

### `breakpoints` Use Xerobi breakpoints

`sm` 600, `md` 900, `lg` 1200, `xl` 1536. They differ from Tailwind's defaults and there is no `2xl`. Design at 360px first.

**Good**

```tsx
;<div className="grid grid-cols-1 gap-space-md md:grid-cols-2 xl:grid-cols-3" />
```

**Avoid**

```tsx
;<div className="grid grid-cols-1 min-[768px]:grid-cols-2 2xl:grid-cols-4" />
```

### `responsive-reflow` Design from 360px and let content reflow

Start at 360px with one column, then add columns at `sm` 600, `md` 900, `lg` 1200 and `xl` 1536. Content must reflow without horizontal scroll at 320px wide and at 200% zoom (WCAG reflow). Use `min-w-0` and wrapping instead of fixed widths, wide tables scroll inside their own container, and fixed pixel widths are limited to the `--layout-*` tokens. Size to the container where you can (`@container` queries), not to the viewport. Check 360, 600, 900, 1200 and 1536.

**Good**

```tsx
;<div className="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-4">
  <div className="min-w-0">...</div>
</div>
```

**Avoid**

```tsx
;<div className="flex w-[1100px] gap-6">
  <div className="w-[260px]">...</div>
</div>
```

### `layer-tokens` Use named layers

`z-local` for decoration inside one component, `z-sticky`, `z-sticky-raised` and `z-overlay` for sticky cells and handles inside a scroll container, then `z-app-bar`, `z-drawer`, `z-modal`, `z-fullscreen`, `z-toast`, `z-tooltip`. Do not invent a number to win a stacking fight; fix the stacking context.

**Good**

```tsx
;<header className="sticky top-0 z-app-bar" />
```

**Avoid**

```tsx
;<header className="sticky top-0 z-[9999]" />
```

### `logical-properties` Use logical properties so right-to-left works

Direction is a setting (`ThemeProvider` sets `dir`), so every product must work in RTL. Use start and end utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `rounded-s-md`) instead of left and right. Flip icons that imply direction (chevrons, arrows, back) with `rtl:rotate-180`, and leave icons that do not (search, play, check). Numbers, code and URLs stay left-to-right; wrap them in `dir="ltr"` inside RTL text when needed.

**Good**

```tsx
<Button><ChevronRightIcon className="rtl:rotate-180" />Next</Button>
<div className="ps-space-md text-start" />
```

**Avoid**

```tsx
<Button><ChevronRightIcon />Next</Button>
<div className="pl-4 text-left" />
```

## Elevation and motion

### `elevation-roles` Match elevation to what the element is

| Use                           | Token                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| Cards and panels at rest      | `shadow-card`                                                                                           |
| Menus, popovers, select lists | `shadow-dropdown`                                                                                       |
| Dialogs and drawers           | `shadow-dialog`                                                                                         |
| Hovered filled button (lift)  | `shadow-z8`, or the colour shadow (`shadow-primary`, `shadow-error` and so on) for that button's colour |
| Generic steps                 | `shadow-z1`, `z4`, `z8`, `z12`, `z16`, `z20`, `z24`                                                     |

Higher means closer to the user, so do not put a `z24` shadow on a resting card. Flat content gets a border and no shadow. Dark mode multiplies shadow strength by 2.5 and adds a 1px light ring, which only works with these tokens; see `dark-mode-surfaces`. Coloured shadows are for the matching filled button only.

**Good**

```tsx
;<div className="rounded-xl bg-popover shadow-dropdown" />
```

**Avoid**

```tsx
;<div className="rounded-xl bg-white shadow-lg shadow-black/20" />
```

### `motion-purpose` Move only to explain a change, and keep it short

Use the duration tokens: `shortest` 150ms (hover, press, small fades), `shorter` 200ms (menus, tooltips), `short` 250ms, `standard` 300ms (panels and drawers), `complex` 375ms, `entering-screen` 225ms and `leaving-screen` 195ms. In Tailwind that is `duration-150`, `duration-200`, `duration-300`, or `var(--duration-*)` in CSS. Elements entering decelerate (`ease-out`), elements leaving accelerate (`ease-in`), movement inside the screen uses `ease-in-out`. Animate `opacity` and `transform`, not layout properties like `width` or `top`. Never let motion be the only way to learn something changed, and avoid loops, parallax and auto-playing animation. Ripple is on by default for buttons and list items; do not add a second press effect.

**Good**

```tsx
;<div className="transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none" />
```

**Avoid**

```tsx
;<div className="animate-bounce transition-all duration-700" />
```

## Iconography

### `icon-library` Use Lucide icons at token sizes, inheriting colour

Icons come from `lucide-react` (stroke width 2); brand and product marks come from `@xerobi/icons-react`. Sizes are `size-icon-xs` 14, `sm` 16 (default inside controls), `md` 18, `lg` 20, `xl` 24. Icons use `currentColor`, so colour them with a `text-*` class on the parent, never a hex value. Do not mix icon families, scale an icon with `scale-*`, or draw one with a raw `<svg>` when Lucide has it.

**Good**

```tsx
;<Button>
  <PlusIcon />
  Add member
</Button>
```

**Avoid**

```tsx
;<Button>
  <svg width="15" height="15" fill="#1A73E8">
    ...
  </svg>
  Add member
</Button>
```

### `icon-meaning` Pair icons with text, and hide decorative ones from assistive tech

An icon next to a visible label is decorative: add `aria-hidden="true"` (the library does this inside buttons and alerts). An icon that stands alone carries the meaning, so it needs an accessible name (`aria-label`, or visually hidden text) and, if not obvious, a tooltip. Use familiar icons for familiar jobs (trash for delete, pencil for edit, magnifier for search) and do not invent a metaphor. Do not use an icon alone for a rare or destructive action.

**Good**

```tsx
<Button variant="ghost" size="icon" aria-label="Delete project"><TrashIcon /></Button>
<Button><DownloadIcon aria-hidden="true" />Download report</Button>
```

**Avoid**

```tsx
;<Button variant="ghost" size="icon">
  <TrashIcon />
</Button>
```

## Actions

### `one-primary-action` One primary action per region

A page region, dialog or card has one filled primary button. Secondary actions use `outline` or `ghost`. Destructive actions use `color="error"`.

**Good**

```tsx
;<DialogFooter>
  <Button variant="outline">Cancel</Button>
  <Button>Save changes</Button>
</DialogFooter>
```

**Avoid**

```tsx
;<DialogFooter>
  <Button>Cancel</Button>
  <Button>Save changes</Button>
</DialogFooter>
```

### `button-variants` Choose the variant by importance

`default` (filled primary) is the single main action. `outline` and `secondary` are supporting actions. `ghost` is for toolbars, table rows and icon buttons. `link` is for navigation in running text. `soft` is a quiet filled style for status colours. `destructive` is for irreversible actions, always behind an `AlertDialog`. Sizes are `xs` 24, `sm` 30, `default` 36, `lg` 48, with `icon`, `icon-xs`, `icon-sm` and `icon-lg` for square buttons. Use `default` size in forms and pages, `sm` inside dense tables and toolbars, and `lg` for a single hero or mobile call to action. A button navigates when it renders a link (`render={<a href>}`) and acts otherwise.

**Good**

```tsx
<Button variant="outline">Cancel</Button>
<Button size="sm" variant="ghost">Edit</Button>
<Button render={<a href="/billing" />} nativeButton={false} variant="link">View billing</Button>
```

**Avoid**

```tsx
;<Button onClick={() => router.push('/billing')} variant="link">
  View billing
</Button>
```

### `loading-state` Show progress on the control that was activated

Use the button's `loading` prop. It disables the control and shows a spinner without changing its width. Do not swap the label for "Loading...".

**Good**

```tsx
;<Button loading={isPending}>Save changes</Button>
```

**Avoid**

```tsx
;<Button disabled={isPending}>{isPending ? 'Loading...' : 'Save changes'}</Button>
```

### `confirm-destructive` Confirm destructive actions in an alert dialog

Deleting, revoking or anything that cannot be undone uses `AlertDialog`, names the object being affected, and the confirm button uses the error colour. Do not use a plain `Dialog`.

**Good**

```tsx
;<AlertDialog>
  <AlertDialogTrigger
    render={
      <Button variant="outline" color="error">
        Delete project
      </Button>
    }
  />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Delete "Billing site"?</AlertDialogTitle>
      <AlertDialogDescription>
        Its deployments and domains are removed. This cannot be undone.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction>Delete project</AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

**Avoid**

```tsx
;<Dialog>
  <DialogContent>
    <Button color="error">Delete</Button>
  </DialogContent>
</Dialog>
```

### `icon-button-name` Give icon-only buttons an accessible name

Use `aria-label`, and a tooltip when the icon is not self-evident.

**Good**

```tsx
;<Button size="icon" variant="ghost" aria-label="Open settings">
  <SettingsIcon />
</Button>
```

**Avoid**

```tsx
;<Button size="icon" variant="ghost">
  <SettingsIcon />
</Button>
```

## Choosing components

### `overlay-choice` Pick the overlay that matches the task

| Need                                                                    | Use                                                                                |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Confirm something irreversible                                          | `AlertDialog`                                                                      |
| A focused task or short form that blocks the page                       | `Dialog`                                                                           |
| A longer form, filters or details beside the page, especially on mobile | `Sheet` (fixed side) or `Drawer` (swipeable)                                       |
| Small interactive content anchored to a control                         | `Popover`                                                                          |
| A list of actions                                                       | `DropdownMenu` (button) or `ContextMenu` (right-click, with a visible alternative) |
| A name or short hint for a control                                      | `Tooltip`                                                                          |
| A preview of a link or entity on hover                                  | `HoverCard` (never the only way to reach the content)                              |
| Persistent or blocking message                                          | `Alert` or `Banner` in the page                                                    |
| Confirmation of something that just happened                            | Toast                                                                              |

Do not stack dialogs more than one deep, do not open a dialog on page load, and prefer a page for anything longer than a short form.

**Good**

```tsx
;<Sheet>
  <SheetTrigger render={<Button variant="outline">Filters</Button>} />
  <SheetContent>...</SheetContent>
</Sheet>
```

**Avoid**

```tsx
;<Dialog open>{/* a 20-field form with its own scrolling and a nested dialog */}</Dialog>
```

### `choice-controls` Pick the input that fits the choice

| Choice                                                              | Use                                            |
| ------------------------------------------------------------------- | ---------------------------------------------- |
| On or off that applies immediately                                  | `Switch`                                       |
| On or off that is saved with a form, or several independent options | `Checkbox`                                     |
| One of 2 to 5 visible options                                       | `RadioGroup` (or `ToggleGroup` for view modes) |
| One of 6 to about 15 options                                        | `Select`                                       |
| One of many options with search                                     | `Combobox` or `Autocomplete`                   |
| A native picker on mobile or a very simple list                     | `NativeSelect`                                 |
| A number with steppers, or a precise value                          | `NumberInput`                                  |
| A range or a rough value                                            | `Slider`                                       |
| A date or time                                                      | `DatePicker` or `DateTimePicker`               |
| A code or one-time passcode                                         | `InputOTP`                                     |

A switch must take effect immediately; if a Save button is needed, use a checkbox.

**Good**

```tsx
<Field.RadioGroup name="plan" label="Plan" options={plans} />
<Field.Switch name="emailAlerts" label="Email alerts" />
```

**Avoid**

```tsx
;<Select options={['Monthly', 'Yearly']} />
```

### `navigation-choice` Use the right navigation for the depth

Top-level app sections go in the `sidebar` or `layout-dashboard` nav, marketing sites use `layout-main` with `mega-menu` or `navigation-menu`, and the current page is marked (`aria-current="page"` is set by the nav blocks). `Tabs` switch views of the same object and stay on the page (`line` for page tabs, `pill` for compact filters, `default` inside a card). Use `Breadcrumb` when pages are three or more levels deep, `Pagination` for long lists the user steps through, and an in-page back link instead of the browser-back icon for a known parent. Navigation items are links, not buttons.

**Good**

```tsx
;<Tabs defaultValue="overview">
  <TabsList variant="line">
    <TabsTrigger value="overview">Overview</TabsTrigger>
    <TabsTrigger value="members">Members</TabsTrigger>
  </TabsList>
</Tabs>
```

**Avoid**

```tsx
;<div className="flex gap-4">
  <span onClick={() => setTab('overview')}>Overview</span>
</div>
```

### `data-display-choice` Choose the display by the data

| Data                                                 | Use                                                        |
| ---------------------------------------------------- | ---------------------------------------------------------- |
| A few rows, no interaction                           | `Table` primitives                                         |
| Many rows that need sort, filter, paginate or select | `data-table` block                                         |
| A list of mixed rows with media and actions          | `Item`                                                     |
| A grouped summary or an object                       | `Card`                                                     |
| A short status or count                              | `Badge` or `Chip` (`Chip` for removable or clickable tags) |
| A trend, comparison or share                         | A chart with a data table or summary alternative           |

Right-align numbers and use `tabular-nums`, left-align text, put units in the column header, and give each table a caption or `aria-label`. Use `Skeleton` rows while loading and `EmptyContent` when there is nothing to show.

**Good**

```tsx
;<Table>
  <TableCaption>Invoices</TableCaption>
  <TableHeader>...</TableHeader>
  <TableBody>
    <TableRow>
      <TableCell className="text-end tabular-nums">$1,240.00</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

**Avoid**

```tsx
;<div className="grid grid-cols-4">
  {rows.map((r) => (
    <div>{r.amount}</div>
  ))}
</div>
```

## Feedback and states

### `design-every-state` Design loading, empty, error and success

Every list, table and form has all four. Use `Skeleton` for loading, `EmptyContent` for empty, `Alert` for persistent errors and a toast (`toast` from `@xerobi/ui/toast`) for transient confirmation.

**Good**

```tsx
{
  items.length === 0 ? (
    <EmptyContent
      title="No projects yet"
      description="Create a project to get started."
      action={<Button>Create project</Button>}
    />
  ) : (
    <ProjectList items={items} />
  )
}
```

**Avoid**

```tsx
{
  items.map((item) => <ProjectRow key={item.id} {...item} />)
}
```

### `toast-vs-alert` Transient feedback is a toast, persistent feedback is an alert

A toast confirms something that already happened and goes away. An alert stays until the condition is resolved. Mount `<Toaster />` once near the root, then call `toast.add({ title, description, type })` from anywhere; the API matches the shadcn toast. `type` is `default`, `success`, `error`, `warning`, `info` or `loading`, and `actionProps` adds a button. `toast.promise`, `toast.update` and `toast.close` are available. Do not use a toast for an error the user must act on or for anything they could miss; it disappears.

**Good**

```tsx
toast.add({ title: "Project created", type: "success" })
<Alert variant="warning">Your plan expires in 3 days.</Alert>
```

**Avoid**

```tsx
toast.add({ title: 'Your plan expires in 3 days.', type: 'warning' })
```

## Forms

### `forms-on-tanstack` Build forms with the form block

Use `useForm`, `Form` and the `Field*` components. They wire validation, error text and accessibility. Do not combine raw inputs with ad hoc state.

**Good**

```tsx
const form = useForm({ defaultValues: { name: "" }, onSubmit: save })
<Form form={form}>
  <Field.Text name="name" label="Project name" />
  <Button type="submit" loading={form.state.isSubmitting}>Create project</Button>
</Form>
```

**Avoid**

```tsx
const [name, setName] = useState("")
const [error, setError] = useState("")
<input value={name} onChange={(e) => setName(e.target.value)} />
```

### `form-layout` Lay forms out in one column with the stack roles

One column, labels above controls, `max-w-form` (640px) wide, fields separated by `gap-stack-form`, groups by `gap-stack-section`, and the actions at the end (`gap-inline-actions`, primary last on desktop). Put related controls in a `fieldset` with a `legend`. Use two columns only for naturally paired fields (first and last name, city and postcode) and stack them below `sm`. Set `autocomplete`, `inputmode` and `type` so mobile keyboards and password managers help.

**Good**

```tsx
;<Form form={form} className="flex max-w-form flex-col gap-stack-form">
  <Field.Text name="email" label="Email" type="email" autoComplete="email" />
  <div className="flex justify-end gap-inline-actions">
    <Button variant="outline">Cancel</Button>
    <Button type="submit">Save changes</Button>
  </div>
</Form>
```

**Avoid**

```tsx
;<form className="grid grid-cols-3 gap-2">
  <input placeholder="Email" />
  <input placeholder="Phone" />
  <input placeholder="Name" />
</form>
```

### `labels-always` Every field has a visible label

Placeholders are examples, not labels. Mark optional fields, not required ones.

**Good**

```tsx
;<Field.Text
  name="domain"
  label="Custom domain"
  helperText="Optional"
  placeholder="app.example.com"
/>
```

**Avoid**

```tsx
;<Input placeholder="Custom domain" />
```

### `validation-timing` Validate after the user acts, then keep it current

Do not show an error before the user has touched a field. Validate on blur or submit, and after a failed submit re-validate on change so the message clears as soon as it is fixed (`revalidateLogic({ mode: "submit", modeAfterSubmission: "change" })`). Keep the submit button enabled so the user can learn what is wrong, and on a failed submit move focus to the first invalid field and show a summary `Alert` when the form is long.

**Good**

```tsx
const form = useForm({
  defaultValues,
  validationLogic: revalidateLogic({
    mode: 'submit',
    modeAfterSubmission: 'change',
  }),
  onSubmit: save,
})
```

**Avoid**

```tsx
;<Button type="submit" disabled={!form.state.isValid}>
  Create project
</Button>
```

### `input-size-mobile` Keep inputs at 16px below the sm breakpoint

The library does this for you. Do not override the input font size, or iOS zooms the page on focus.

**Good**

```tsx
;<Input />
```

**Avoid**

```tsx
;<Input className="text-sm" />
```

## Content

### `plain-language` Write short, specific, calm copy

Say what happened, why, and what to do next, in the user's words. Use active voice, present tense and contractions, avoid jargon and internal names, do not blame the user ("You entered" becomes "Enter"), skip exclamation marks and humour in errors, and keep a term the same everywhere ("project" is never also "workspace" on the same screen). Format numbers, dates, currency and plurals with `Intl` and the user's locale, not by hand. Link text and button labels make sense out of context. No lorem ipsum or placeholder text in shipped UI.

**Good**

```tsx
;<p>Your plan renews on {new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(date)}.</p>
```

**Avoid**

```tsx
;<p>Oops!! Something went wrong with ur plan :( Error code 0x80004005</p>
```

### `sentence-case` Write headings and buttons in sentence case

Capitalise the first word and proper nouns only. Never uppercase with CSS except `overline`.

**Good**

```tsx
;<Button>Create project</Button>
```

**Avoid**

```tsx
;<Button>CREATE PROJECT</Button>
```

### `button-labels` Label buttons with a verb and the object

Say what happens. Avoid "OK", "Submit" and "Yes".

**Good**

```tsx
<Button>Delete project</Button>
<Button variant="outline">Cancel</Button>
```

**Avoid**

```tsx
;<Button>OK</Button>
```

### `error-messages` Say what failed and how to fix it

Inline, next to the field, in plain language. Never "Invalid input".

**Good**

```tsx
;<HelperText errorMessage="Use 3 to 32 characters: letters, numbers and hyphens." />
```

**Avoid**

```tsx
;<HelperText errorMessage="Invalid input" />
```

## Accessibility

### `a11y-targets` Meet WCAG 2.2 AA, and know the numbers

| Requirement                                                | Target                                                                  |
| ---------------------------------------------------------- | ----------------------------------------------------------------------- |
| Body text against its background                           | 4.5:1                                                                   |
| Large text (24px, or 18.66px bold)                         | 3:1                                                                     |
| Icons that carry meaning, focus indicators, control states | 3:1                                                                     |
| Target size                                                | at least 24 by 24 CSS px (36px for the default control)                 |
| Reflow                                                     | no two-way scroll at 320px or 200% zoom                                 |
| Text spacing and zoom                                      | readable at 200% text size; use `rem`, never disable zoom               |
| Motion                                                     | nothing essential depends on animation; honour `prefers-reduced-motion` |

Verified pairs (default brand): text-primary on paper 15.5:1, text-secondary 4.88:1, primary text on white 4.51:1, focus ring 3.27:1 light and 5.01:1 dark. `text-text-disabled` is 2.73:1 and is allowed only for disabled content, never for information the user needs. Known gaps are recorded in `status-contrast`.

**Good**

```tsx
;<p className="text-body2 text-text-secondary">Billed monthly. Cancel any time.</p>
```

**Avoid**

```tsx
;<p className="text-body2 text-text-disabled">Billed monthly. Cancel any time.</p>
```

### `focus-visible` Never remove the focus indicator

If you remove the default outline, add `focus-visible:ring-3 focus-visible:ring-ring`. Programmatic-focus containers such as dialog popups are the only exception. The ring is the primary colour at 80 percent, 3px wide with a 2px offset, and needs 3:1 against the surface (3.27:1 light and 5.01:1 dark at the default brand), so check it when the brand colour changes. Do not hide it behind `overflow-hidden` parents or clip it.

**Good**

```tsx
;<div tabIndex={0} className="outline-none focus-visible:ring-3 focus-visible:ring-ring" />
```

**Avoid**

```tsx
;<div tabIndex={0} className="outline-none" />
```

### `keyboard-parity` Everything reachable by pointer is reachable by keyboard

Use Base UI based components for menus, dialogs, tabs and selects. Do not build interactive widgets from `div` and `onClick`. Tab order follows reading order, so never use a positive `tabindex`; custom widgets follow the matching ARIA pattern, and a keyboard shortcut needs a visible alternative and must not clash with browser or screen reader keys.

**Good**

```tsx
;<Button onClick={open}>Open</Button>
```

**Avoid**

```tsx
;<div onClick={open}>Open</div>
```

### `target-size` Keep targets at least 24px

Controls are 24, 30, 36 or 48px high. Icon buttons below `size="icon-xs"` are not allowed. Use `default` (36px) or larger for the main actions on touch screens, and keep at least `gap-inline-actions` between adjacent targets so they are not hit by mistake.

**Good**

```tsx
;<Button size="icon-xs" variant="ghost" aria-label="Remove tag">
  <XIcon />
</Button>
```

**Avoid**

```tsx
;<button className="size-4" onClick={remove}>
  <XIcon />
</button>
```

### `colour-not-alone` Do not use colour as the only signal

Pair status colours with an icon or text. A red border alone does not tell a colour-blind user a field failed. The same goes for selected, required, sorted, active and chart series: give each a second cue (icon, text, weight, underline, shape or pattern). Links inside text are underlined. `Alert` already adds an icon for each variant, so use it for status messages.

**Good**

```tsx
;<Alert variant="destructive">
  <AlertTitle>Payment failed</AlertTitle>
</Alert>
```

**Avoid**

```tsx
;<input className="border-error" />
```

### `accessible-names` Every control and region has a name, a role and a state

Visible labels name controls (`FormLabel` tied by `htmlFor`). Where no visible text exists use `aria-label`, and use `aria-labelledby` to point at a visible heading for regions and dialogs. Links say where they go ("View invoice 1042", not "Click here"). Repeated controls need unique names ("Delete Billing site"). Do not add ARIA to a native element that already has the semantics, and prefer the library components, which set role and state (`aria-expanded`, `aria-selected`, `aria-checked`, `aria-sort`).

**Good**

```tsx
<a href={`/invoices/${id}`}>View invoice {number}</a>
<Button variant="ghost" size="icon-sm" aria-label={`Delete ${project.name}`}><TrashIcon /></Button>
```

**Avoid**

```tsx
<a href={`/invoices/${id}`}>Click here</a>
<div role="button" aria-label="Delete" onClick={remove}><TrashIcon /></div>
```

### `landmarks-and-skip` Give each page landmarks and a way past the navigation

Every page has one `header`, one `nav` per navigation set (with `aria-label` when there is more than one), one `main` (with `id="main"`), and a `footer`. The first focusable element is a "Skip to content" link that goes to `main` and becomes visible on focus. Set `lang` on `<html>` (and `lang` on foreign-language fragments) and a unique `<title>` per page. The layout blocks provide the landmarks; do not wrap them in extra `div role` replacements.

**Good**

```tsx
<a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-space-md focus:top-space-md focus:z-toast focus:rounded-md focus:bg-card focus:p-space-sm">Skip to content</a>
<main id="main">...</main>
```

**Avoid**

```tsx
<div className="header">...</div><div className="content">...</div>
```

### `form-a11y` Connect labels, help and errors to the control

The form block wires `htmlFor`, `aria-invalid` and `aria-describedby` for you, and `HelperText` renders errors with `role="alert"` so they are announced. When you build a custom field, connect all three yourself, say what is wrong in text (not colour alone), keep the error next to the field, and group radios and checkboxes in a `fieldset` with a `legend`. Set `autocomplete` for personal data (WCAG identify input purpose), do not block paste in password or code fields, and mark required fields in the label text rather than by colour.

**Good**

```tsx
<FormLabel htmlFor="email">Email</FormLabel>
<Input id="email" aria-invalid={!!error} aria-describedby="email-help" />
<HelperText id="email-help" errorMessage={error} />
```

**Avoid**

```tsx
;<Input className={error ? 'border-red-500' : ''} placeholder="Email" />
```

### `live-regions` Announce changes that happen without a page load

Toasts are announced by the toast manager. A blocking error or a failed save uses `role="alert"` (assertive); progress, saved and result counts use `role="status"` (polite). The live region must exist in the DOM before its text changes. Do not move focus for a passive update, do move it for a dialog, a new page view or the first invalid field. Never auto-dismiss a message the user needs to act on, and give toasts enough time (they pause on hover and focus).

**Good**

```tsx
<p role="status" className="text-caption text-text-secondary">{count} results</p>
<Alert variant="destructive" role="alert"><AlertTitle>Payment failed</AlertTitle></Alert>
```

**Avoid**

```tsx
{
  saved && <div className="text-green-500">Saved</div>
}
```

### `images-and-media` Describe images, caption media, never autoplay with sound

Informative images have `alt` text that says what they show or do; decorative images have `alt=""`. Do not put text in an image, and if you must, repeat it as real text. Charts need a text alternative (a summary or a table). Video needs captions and no autoplay with sound, and anything moving for more than five seconds needs a pause control. Reserve image space with an aspect ratio (`AspectRatio`) to avoid layout shift.

**Good**

```tsx
<AspectRatio ratio={16 / 9}><img src={cover} alt="Dashboard showing monthly revenue rising" /></AspectRatio>
<img src={divider} alt="" />
```

**Avoid**

```tsx
;<img src={cover} alt="image" />
```

### `contrast-modes` Test every mode, preset and preference

A change is not done until it works in light and dark, with the product's brand and at least one other preset (`#078DEE`, `#7635DC`, `#FDA92D` and `#FF3030` are the presets; the yellow one flips the contrast text to dark), in LTR and RTL, at `data-density` compact and spacious, with `data-contrast="high"` (the settings drawer toggles it), larger font size, 200% zoom and with `prefers-reduced-motion` on. Use forced-colours aware styles: do not remove borders that give a control its shape, and do not convey state with `box-shadow` or background alone.

**Good**

```tsx
;<ThemeProvider brandColor="#7635DC" defaultMode="system">
  {children}
</ThemeProvider>
```

**Avoid**

```tsx
;<div className="bg-[#fff] dark:hidden" />
```

## Dialogs and overlays

### `dialog-always-mounted` Control dialogs with `open`, do not conditionally render them

Conditional rendering skips exit animation and loses focus restoration.

**Good**

```tsx
;<Dialog open={open} onOpenChange={setOpen}>
  ...
</Dialog>
```

**Avoid**

```tsx
{
  open && <Dialog open>...</Dialog>
}
```

### `dialog-focus` Give overlays a title, a description and a focus path

Dialogs, alert dialogs, sheets and drawers need a visible `Title` (it names the dialog) and a `Description` when the body is not self-explanatory. Focus moves in when they open, stays inside, and returns to the trigger on close (Base UI does this, and conditional rendering breaks it; see `dialog-always-mounted`). `Escape` closes everything except an `AlertDialog` that must be answered. Put the safest action first in the tab order for destructive prompts: Cancel is focused, not the delete button. Do not scroll the page behind an open modal.

**Good**

```tsx
;<AlertDialogContent>
  <AlertDialogTitle>Delete "Billing site"?</AlertDialogTitle>
  <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>...
</AlertDialogContent>
```

**Avoid**

```tsx
;<DialogContent>
  <h2>Delete?</h2>
  <button autoFocus onClick={remove}>
    Delete
  </button>
</DialogContent>
```

### `tooltip-content` Tooltips add a name, not essential information

Anything the user needs to complete a task belongs in the interface, not a tooltip. Touch users never see tooltips.

**Good**

```tsx
;<Tooltip>
  <TooltipTrigger
    render={
      <Button size="icon" variant="ghost" aria-label="Copy link">
        <LinkIcon />
      </Button>
    }
  />
  <TooltipContent>Copy link</TooltipContent>
</Tooltip>
```

**Avoid**

```tsx
;<Tooltip>
  <TooltipTrigger render={<Input />} />
  <TooltipContent>Passwords need 12 characters and a symbol</TooltipContent>
</Tooltip>
```

## Testing and review

### `test-roles` Query by role and accessible name

**Good**

```tsx
screen.getByRole('button', { name: 'Create project' })
```

**Avoid**

```tsx
container.querySelector('.bg-primary')
```

### `a11y-tests` Test accessibility in the unit tests and by keyboard

Run `axe` (from `vitest-axe`) on every new component and block in its default and its error state, and assert with `toHaveNoViolations()`. Drive interactions with `userEvent` using the keyboard (`Tab`, `Enter`, `Space`, `Escape`, arrow keys) and assert focus with `toHaveFocus()`. axe does not catch contrast between brand colours, focus order or meaning, so also do the manual checks in `design-qa`.

**Good**

```tsx
const { container } = render(<ProjectForm />)
expect(await axe(container)).toHaveNoViolations()
await userEvent.tab()
expect(screen.getByRole('textbox', { name: 'Project name' })).toHaveFocus()
```

**Avoid**

```tsx
expect(container.querySelector('.error')).toBeTruthy()
```

### `audit-before-merge` Run the design audit

`bun run audit:design` must report zero errors. New exceptions go in `scripts/audit-allowlist.json` with a reason.

### `design-qa` Run this checklist before you call a UI done

1. Tokens only: no hex, no numeric spacing or z-index, no arbitrary values, `bun run audit:design` shows zero errors.
2. Colour: roles not shades, no default Tailwind palette, status colours mean status, text contrast checked (see `status-contrast`).
3. Spacing: `space-*` steps or roles, grouped by proximity, density-aware, 360px has no horizontal scroll.
4. Type: type roles, one `h1`, no skipped levels, sentence case, readable line length.
5. States: loading, empty, error, success, disabled, hover, focus-visible, selected.
6. Keyboard: reach and operate everything with Tab, Enter, Space, Escape and arrows, visible focus, logical order, no traps.
7. Names and semantics: labels, accessible names for icon buttons, landmarks, `alt`, errors tied to fields.
8. Modes: light, dark, brand presets, RTL, compact and spacious density, high contrast, reduced motion, 200% zoom.
9. Copy: verbs on buttons, specific errors, no placeholder text.
10. Tests: role-based queries and an `axe` assertion.

**Good**

```tsx
;<Button loading={isPending}>Save changes</Button>
```

**Avoid**

```tsx
;<Button className="bg-[#1A73E8]">OK</Button>
```

## Page layouts

Use the layout blocks for page shells instead of building headers and sidebars by hand: `layout-dashboard` (admin shell, vertical, mini or horizontal nav), `layout-main` (marketing site), `layout-auth-centered`, `layout-auth-split`, `layout-simple` (status pages). `layout-core` holds the shared primitives (`LayoutSection`, `HeaderSection`, `MainSection`) and `layout-widgets` the header widgets (account, notifications, search, workspace, language).

- Dimensions come from the `--layout-*` tokens (header height, nav widths). Override them with the `cssVars` prop, never with literal pixel values.
- The nav layout, nav colour, compact layout and density come from the `settings` block. Do not hard-code them.
- Layouts take data and slots as props. Do not import app code (session, router, workspace) into a layout block.
- Nav blocks need `NavProvider` for the current path and the router link, and `ThemeProvider` above them.
