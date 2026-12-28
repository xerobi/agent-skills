import { useRouterState } from '@tanstack/react-router'
import { NavProvider } from '@xerobi/ui/nav-core'
import { defaultSettings, SettingsProvider } from '@xerobi/ui/settings'
import { ThemeProvider } from '@xerobi/ui/theme-provider'
import { Toaster } from '@xerobi/ui/toast'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { NavLink } from './nav-link'

export function Providers({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  return (
    <ThemeProvider defaultMode="system">
      <SettingsProvider defaultSettings={defaultSettings}>
        <NavProvider pathname={pathname} linkRender={<NavLink />}>
          <MotionConfig reducedMotion="user">
            <LazyMotion features={domAnimation} strict>
              {children}
              <Toaster />
            </LazyMotion>
          </MotionConfig>
        </NavProvider>
      </SettingsProvider>
    </ThemeProvider>
  )
}
