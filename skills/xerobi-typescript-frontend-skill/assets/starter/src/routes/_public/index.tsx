import { createFileRoute } from '@tanstack/react-router'
import { Hero } from '#/features/marketing/hero'
import { Story } from '#/features/marketing/story'

export const Route = createFileRoute('/_public/')({
  component: () => (
    <>
      <Hero />
      <Story />
    </>
  ),
})
