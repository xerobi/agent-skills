import { createFileRoute, Link, Outlet } from '@tanstack/react-router'
import { Button } from '@xerobi/ui/button'
import { MainLayout } from '@xerobi/ui/layout-main'
import { env } from '#/config/env'

export const Route = createFileRoute('/_public')({ component: PublicLayout })

function PublicLayout() {
  return (
    <MainLayout
      navData={[
        { title: 'Home', path: '/' },
        { title: 'Dashboard', path: '/dashboard' },
      ]}
      slots={{
        logo: <span className="text-subtitle1">{env.appName}</span>,
        headerRight: (
          <Button size="sm" nativeButton={false} render={<Link to="/login" />}>
            Sign in
          </Button>
        ),
      }}
    >
      <Outlet />
    </MainLayout>
  )
}
