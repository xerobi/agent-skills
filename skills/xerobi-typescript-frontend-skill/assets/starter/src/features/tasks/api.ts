import { createServerFn } from '@tanstack/react-start'
import { requireSession } from '#/libs/require-session'
import { createTaskInput, deleteTaskInput, listTasksInput, updateTaskInput } from '#/validators/task'
import { store } from './store.server'

// Server functions are public endpoints: validate input and check the session in each one.
export const listTasks = createServerFn({ method: 'GET' })
  .middleware([requireSession])
  .validator(listTasksInput)
  .handler(({ data }) => store.list(data.cursor))

export const createTask = createServerFn({ method: 'POST' })
  .middleware([requireSession])
  .validator(createTaskInput)
  .handler(({ data }) => store.create(data.title, data.idempotencyKey))

export const updateTask = createServerFn({ method: 'POST' })
  .middleware([requireSession])
  .validator(updateTaskInput)
  .handler(({ data }) => store.update(data.id, data.done))

export const deleteTask = createServerFn({ method: 'POST' })
  .middleware([requireSession])
  .validator(deleteTaskInput)
  .handler(({ data }) => store.remove(data.id))
