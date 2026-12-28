import { Button } from '@xerobi/ui/button'
import { Checkbox } from '@xerobi/ui/checkbox'
import { Trash2Icon } from 'lucide-react'
import type { Task } from '#/types/task'
import { isPending, useToggleTask } from './mutations'

export function TaskRow({ task, onDelete }: { task: Task; onDelete?: (task: Task) => void }) {
  const toggle = useToggleTask(task.id)
  const pending = isPending(task)
  return (
    <div className="flex items-center gap-inline-actions py-space-2xs">
      <Checkbox
        checked={task.done}
        disabled={pending}
        onCheckedChange={(done) => toggle.mutate(done)}
        aria-label={`Mark "${task.title}" as done`}
      />
      <span className="min-w-0 flex-1 truncate text-body2" title={task.title}>
        {task.title}
      </span>
      {pending && <span className="text-caption text-text-secondary">Saving</span>}
      {onDelete && (
        <Button
          size="icon-sm"
          variant="ghost"
          disabled={pending}
          aria-label={`Delete ${task.title}`}
          onClick={() => onDelete(task)}
        >
          <Trash2Icon aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}
