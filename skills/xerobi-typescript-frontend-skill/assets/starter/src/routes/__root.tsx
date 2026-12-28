/// <reference types="vite/client" />
import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, HeadContent, Outlet, Scripts } from '@tanstack/react-router'
import { getThemeInitScript } from '@xerobi/ui/lib/theme-script'
import type { ReactNode } from 'react'
import { Providers } from '#/components/providers'
import { NotFound, PageError } from '#/components/route-states'
import { env } from '#/config/env'
import appCss from '#/styles/app.css?url'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: env.appName },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: Document,
  component: () => (
    <Providers>
      <Outlet />
    </Providers>
  ),
  notFoundComponent: NotFound,
  errorComponent: PageError,
})

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Sets light or dark before first paint, so the page does not flash. */}
        <script dangerouslySetInnerHTML={{ __html: getThemeInitScript() }} />
        <HeadContent />
      </head>
      <body className="bg-background text-text-primary">
        {children}
        <Scripts />
      </body>
    </html>
  )
}
