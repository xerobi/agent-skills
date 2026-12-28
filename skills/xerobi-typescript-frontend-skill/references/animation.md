# Animation: motion/react, GSAP, Three.js

## Which one

| Job | Tool |
| --- | --- |
| Enter, exit, reorder, small state changes in the app | `motion/react` |
| Scroll-driven or multi-step sequences on public pages | GSAP |
| Real 3D on public pages or a 3D product feature | Three.js via `@react-three/fiber` |
| Hover, focus, colour | CSS transitions with duration tokens |

Check `xerobi-ui` first: `animate`, `scroll-reveal`, `marquee`, `ripple` and others exist.

## Rules

- Motion explains a change. App screens have no parallax, loops or autoplay.
- Public pages may use GSAP and Three.js. This goes further than the design skill's default,
  so keep it to those pages, and always with a reduced-motion result that shows everything.
- Anything moving for more than 5 seconds needs a pause control (WCAG 2.2.2). The starter's
  shape stops after 4 seconds.
- Animate `transform` and `opacity` only. Never delay an optimistic result behind an animation.
- Durations and easing come from tokens: `libs/motion.ts`.

## motion/react

`Providers` sets `MotionConfig reducedMotion="user"` and `LazyMotion` in `strict` mode, so
import `* as m from 'motion/react-m'`; `motion.div` throws. `layout` animations and drag need
`domMax` in place of `domAnimation`.

```tsx
<AnimatePresence initial={false}>
  {items.map((item) => (
    <m.li key={rowKey(item)} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      exit={{ opacity: 0 }} transition={transition.enter} />
  ))}
</AnimatePresence>
```

`initial={false}` stops server-rendered rows animating on load. `reducedMotion="user"` stops
transform and layout motion but keeps opacity.

## GSAP

Use `useGSAP` with a `scope` ref, so animations and ScrollTriggers are reverted on unmount.
Wrap them in `gsap.matchMedia()` for `(prefers-reduced-motion: no-preference)`. Register
plugins once at module level. Use `once: true` for reveals. Do not let GSAP and motion animate
the same element. See `features/marketing/story.tsx`.

## Three.js

See `features/marketing/hero.tsx` and `hero-scene.tsx`.

- Load with `lazy` inside `ClientOnly`: no WebGL on the server, none in other pages' bundles.
- Reserve the space with a fixed-ratio box; mark decoration `aria-hidden`.
- `frameloop="demand"` when off screen, reduced or settled. `dpr={[1, 2]}`.
- Move objects in `useFrame` with `delta`, not with React state.
- Read brand colour from the CSS token; WebGL cannot use `var()`. Re-read it if the theme can
  change while the scene is shown.
- Keep models and textures small and compressed. Show a still image if WebGL fails: wrap the
  scene in an error boundary when the visual carries meaning.
- `THREE.Clock` deprecation warnings currently come from inside `@react-three/fiber`.
