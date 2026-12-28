import { toast } from '@xerobi/ui/toast'
import { useOptimisticMutation } from '#/libs/optimistic'
import type { Task } from '#/types/task'
import {
  findItem,
  type Pages,
  patchItem,
  positionOf,
  prependItem,
  removeItem,
  replaceItem,
  restoreItem,
} from '#/utils/pages'
import { createTask, deleteTask, updateTask } from './api'
import { taskKeys } from './queries'

type TaskPages = Pages<Task>

/** Temporary ids mark rows the server has not confirmed. Actions on them stay disabled. */
export const isPending = (task: Task) => task.id.startsWith('temp-')

// Keeps a row's React key stable when its temporary id becomes the server id.
const rowKeys = new Map<string, string>()
export const rowKey = (task: Task) => rowKeys.get(task.id) ?? task.id

export type CreateVariables = { title: string; idempotencyKey: string }
const temporaryId = (v: CreateVariables) => `temp-${v.idempotencyKey}`

export function useCreateTask() {
  const mutation = useOptimisticMutation<TaskPages, CreateVariables, Task, null>({
    queryKey: taskKeys.list(),
    mutationFn: (data) => createTask({ data }),
    snapshot: () => null,
    apply: (cache, v) =>
      prependItem(cache, {
        id: temporaryId(v),
        title: v.title,
        done: false,
        createdAt: new Date().toISOString(),
      }),
    confirm: (cache, task, v) => {
      rowKeys.set(task.id, temporaryId(v))
      // A refetch may already hold the server row; then only the temporary one goes.
      return findItem(cache, task.id)
        ? removeItem(cache, temporaryId(v))
        : replaceItem(cache, temporaryId(v), task)
    },
    revert: (cache, _snapshot, v) => removeItem(cache, temporaryId(v)),
    onError: (_error, v) =>
      toast.add({
        title: `Couldn't add "${v.title}"`,
        description: 'Check your connection and try again.',
        type: 'error',
        // Same variables, same idempotency key: a retry cannot create a duplicate.
        actionProps: { children: 'Try again', onClick: () => mutation.mutate(v) },
      }),
  })
  return mutation
}

export function useToggleTask(id: string) {
  return useOptimisticMutation<TaskPages, boolean, Task, boolean | undefined>({
    queryKey: taskKeys.list(),
    scope: `task-${id}`,
    mutationFn: (done) => updateTask({ data: { id, done } }),
    snapshot: (cache) => findItem(cache, id)?.done,
    apply: (cache, done) => patchItem(cache, id, { done }),
    revert: (cache, previous, done) =>
      // Skip if a newer click has changed the value since.
      previous === undefined || findItem(cache, id)?.done !== done
        ? cache
        : patchItem(cache, id, { done: previous }),
    onError: () => toast.add({ title: "Couldn't update the task", type: 'error' }),
  })
}

export function useDeleteTask() {
  return useOptimisticMutation<
    TaskPages,
    Task,
    void,
    ReturnType<typeof positionOf>
  >({
    queryKey: taskKeys.list(),
    mutationFn: async (task) => void (await deleteTask({ data: { id: task.id } })),
    snapshot: (cache, task) => positionOf(cache, task.id),
    apply: (cache, task) => removeItem(cache, task.id),
    revert: (cache, at, task) => (at ? restoreItem(cache, task, at) : cache),
    onError: (_error, task) => toast.add({ title: `Couldn't delete "${task.title}"`, type: 'error' }),
  })
}
