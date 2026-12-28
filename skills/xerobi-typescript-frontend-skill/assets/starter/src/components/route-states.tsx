import { Link } from '@tanstack/react-router'
import { Alert, AlertDescription, AlertTitle } from '@xerobi/ui/alert'
import { Button } from '@xerobi/ui/button'
import { EmptyContent } from '@xerobi/ui/empty-content'
import { SimpleLayout } from '@xerobi/ui/layout-simple'
import { Skeleton } from '@xerobi/ui/skeleton'

export function PagePending() {
  return (
    <div className="flex flex-col gap-stack-section p-inset-card" role="status" aria-label="Loading">
      <Skeleton className="h-control-lg w-full max-w-narrow" />
      <Skeleton className="h-control-lg w-full" />
      <Skeleton className="h-control-lg w-full" />
    </div>
  )
}

export function PageError({ reset }: { reset: () => void }) {
  // Never render error.message: it can carry internal details.
  return (
    <div className="flex max-w-form flex-col items-start gap-stack-form p-inset-card">
      <Alert variant="destructive" role="alert">
        <AlertTitle>This page couldn't load</AlertTitle>
        <AlertDescription>Check your connection and try again.</AlertDescription>
      </Alert>
      <Button variant="outline" onClick={reset}>
        Try again
      </Button>
    </div>
  )
}

export function NotFound() {
  return (
    <SimpleLayout slotProps={{ content: { compact: true } }}>
      <EmptyContent
        title="Page not found"
        description="The address may be wrong, or the page has moved."
        action={
          <Button nativeButton={false} render={<Link to="/" />}>
            Go to the home page
          </Button>
        }
      />
    </SimpleLayout>
  )
}
