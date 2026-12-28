import { createFileRoute } from '@tanstack/react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@xerobi/ui/card'
import { PagePending } from '#/components/route-states'
import { AddTask } from '#/features/tasks/add-task'
import { tasksQuery } from '#/features/tasks/queries'
import { TaskList } from '#/features/tasks/task-list'

/** A tiny UI: no shell, compact density, one job. */
export const Route = createFileRoute('/widget')({
  loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(tasksQuery()),
  pendingComponent: PagePending,
  component: () => (
    <main className="p-space-xs" data-density="compact">
      <Card className="mx-auto max-w-narrow">
        <CardHeader>
          <CardTitle>Quick tasks</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-stack-form">
          <AddTask />
          <TaskList limit={5} />
        </CardContent>
      </Card>
    </main>
  ),
})
