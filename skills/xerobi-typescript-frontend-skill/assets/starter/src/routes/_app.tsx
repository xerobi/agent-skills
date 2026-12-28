import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { DashboardContent, DashboardLayout } from '@xerobi/ui/layout-dashboard'
import { LayoutDashboardIcon, ListTodoIcon } from 'lucide-react'
import { PageError, PagePending } from '#/components/route-states'
import { env } from '#/config/env'
import { auth } from '#/libs/auth'

export const Route = createFileRoute('/_app')({
  // Convenience only: server functions check the session again.
  beforeLoad: async ({ location }) => {
    const session = await auth.getSession()
    if (!session && !env.isDev) throw redirect({ to: '/login', search: { returnTo: location.pathname } })
    return { session }
  },
  component: AppLayout,
  pendingComponent: PagePending,
  errorComponent: PageError,
})

const navData = [
  {
    subheader: 'Workspace',
    items: [
      { title: 'Overview', path: '/dashboard', icon: <LayoutDashboardIcon /> },
      { title: 'Tasks', path: '/tasks', icon: <ListTodoIcon /> },
    ],
  },
]

function AppLayout() {
  return (
    <DashboardLayout navData={navData} slots={{ logo: <span className="text-subtitle1">{env.appName}</span> }}>
      {/* DashboardContent only pads from `lg`; add the page gutter below it. */}
      <DashboardContent className="max-lg:px-gutter-page">
        <Outlet />
      </DashboardContent>
    </DashboardLayout>
  )
}
