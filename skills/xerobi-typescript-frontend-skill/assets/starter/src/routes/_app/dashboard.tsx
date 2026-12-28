import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@xerobi/ui/card'
import { PagePending } from '#/components/route-states'
import { tasksQuery } from '#/features/tasks/queries'
import { allItems } from '#/utils/pages'

export const Route = createFileRoute('/_app/dashboard')({
  loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(tasksQuery()),
  pendingComponent: PagePending,
  component: Overview,
})

function Overview() {
  // Same query key as the task page, so an optimistic change shows here at once.
  const { data } = useSuspenseInfiniteQuery(tasksQuery())
  const tasks = allItems(data)
  const done = tasks.filter((task) => task.done).length
  const stats = [
    { label: 'Open tasks', value: tasks.length - done },
    { label: 'Done', value: done },
    { label: 'Loaded', value: tasks.length },
  ]
  return (
    <div className="flex flex-col gap-stack-page">
      <h1 className="text-h3">Overview</h1>
      <div className="grid grid-cols-1 gap-space-md sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardTitle className="text-subtitle2 text-text-secondary">{stat.label}</CardTitle>
            </CardHeader>
            <CardContent className="text-h4 tabular-nums">{stat.value}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
