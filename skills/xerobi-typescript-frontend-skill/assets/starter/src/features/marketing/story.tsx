import { useGSAP } from '@gsap/react'
import { Card, CardContent, CardHeader, CardTitle } from '@xerobi/ui/card'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef } from 'react'
import { transition } from '#/libs/motion'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const steps = [
  { title: 'First benefit', body: 'Explain it in one short sentence.' },
  { title: 'Second benefit', body: 'Explain it in one short sentence.' },
  { title: 'Third benefit', body: 'Explain it in one short sentence.' },
]

export function Story() {
  const scope = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      // No animation at all when the visitor asks for reduced motion.
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-step]', {
          y: 32,
          opacity: 0,
          stagger: 0.1,
          duration: transition.enter.duration,
          ease: 'power2.out',
          scrollTrigger: { trigger: scope.current, start: 'top 80%', once: true },
        })
      })
    },
    { scope },
  )
  return (
    <section
      ref={scope}
      aria-labelledby="story-title"
      className="mx-auto flex max-w-page flex-col gap-stack-section px-gutter-page py-space-4xl"
    >
      <h2 id="story-title" className="text-h3">
        Why teams choose it
      </h2>
      <ul className="grid grid-cols-1 gap-space-md md:grid-cols-3">
        {steps.map((step) => (
          <li key={step.title} data-step>
            <Card className="h-full">
              <CardHeader>
                <CardTitle>{step.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-body2 text-text-secondary">{step.body}</CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
