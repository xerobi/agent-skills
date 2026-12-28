import { ClientOnly, Link } from '@tanstack/react-router'
import { Button } from '@xerobi/ui/button'
import * as m from 'motion/react-m'
import { lazy, Suspense } from 'react'
import { transition } from '#/libs/motion'

// three.js is large: it loads only on this page, only in the browser.
const HeroScene = lazy(() => import('./hero-scene'))

export function Hero() {
  return (
    <section className="mx-auto grid max-w-page grid-cols-1 items-center gap-space-2xl px-gutter-page py-space-4xl md:grid-cols-2">
      {/* Only transform animates, so the heading is readable before JavaScript runs. */}
      <m.div
        className="flex min-w-0 flex-col items-start gap-stack-section"
        initial={{ y: 16 }}
        animate={{ y: 0 }}
        transition={transition.enter}
      >
        <h1 className="text-h2">Say what your product does in one line</h1>
        <p className="max-w-narrow text-body1 text-text-secondary">
          Add the one detail that makes someone want to try it.
        </p>
        <Button size="lg" nativeButton={false} render={<Link to="/dashboard" />}>
          Open the dashboard
        </Button>
      </m.div>
      {/* The box keeps its size while the scene loads, so nothing shifts. */}
      <div className="aspect-square w-full min-w-0 rounded-2xl bg-muted" aria-hidden="true">
        <ClientOnly>
          <Suspense>
            <HeroScene />
          </Suspense>
        </ClientOnly>
      </div>
    </section>
  )
}
