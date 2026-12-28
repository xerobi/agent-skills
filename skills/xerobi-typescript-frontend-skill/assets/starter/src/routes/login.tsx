import { createFileRoute } from '@tanstack/react-router'
import { Button } from '@xerobi/ui/button'
import { AuthCenteredContent, AuthCenteredLayout } from '@xerobi/ui/layout-auth-centered'
import { toast } from '@xerobi/ui/toast'
import { z } from 'zod'
import { auth } from '#/libs/auth'

/** Accept same-site paths only, so a crafted link cannot send a user elsewhere. */
const safePath = z.string().regex(/^\/(?![/\\])/).catch('/dashboard')

export const Route = createFileRoute('/login')({
  validateSearch: z.object({ returnTo: safePath.optional() }),
  component: Login,
})

function Login() {
  const { returnTo = '/dashboard' } = Route.useSearch()
  return (
    <AuthCenteredLayout>
      <AuthCenteredContent className="flex flex-col gap-stack-form">
        <h1 className="text-h5">Sign in</h1>
        <p className="text-body2 text-text-secondary">Use your Xerobi account to continue.</p>
        <Button
          onClick={() =>
            auth.signIn(returnTo).catch(() => toast.add({ title: 'Sign in is not set up yet', type: 'error' }))
          }
        >
          Continue
        </Button>
      </AuthCenteredContent>
    </AuthCenteredLayout>
  )
}
