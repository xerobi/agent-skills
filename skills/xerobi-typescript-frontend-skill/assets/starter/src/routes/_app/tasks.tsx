import { createFileRoute } from '@tanstack/react-router'
import { Card, CardContent } from '@xerobi/ui/card'
import { PagePending } from '#/components/route-states'
import { AddTask } from '#/features/tasks/add-task'
import { tasksQuery } from '#/features/tasks/queries'
import { TaskList } from '#/features/tasks/task-list'

export const Route = createFileRoute('/_app/tasks')({
  // Data starts loading on link hover and is rendered on the server on first visit.
  loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(tasksQuery()),
  pendingComponent: PagePending,
  component: Tasks,
})

function Tasks() {
  return (
    <div className="flex max-w-form flex-col gap-stack-section">
      <h1 className="text-h3">Tasks</h1>
      <Card>
        <CardContent className="flex flex-col gap-stack-form">
          <AddTask />
          <TaskList />
        </CardContent>
      </Card>
    </div>
  )
}
