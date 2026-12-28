/**
 * DEMO DATA, in memory, per isolate. Delete it when you connect a real backend:
 * have api.ts call your Hono API from the server function, forwarding the session.
 */
import type { Page, Task } from '#/types/task'
import { PAGE_SIZE } from '#/constants/query'

const tasks: Task[] = ['Review the design tokens', 'Connect the API', 'Ship the dashboard'].map(
  (title) => ({ id: crypto.randomUUID(), title, done: false, createdAt: new Date().toISOString() }),
)
const byKey = new Map<string, Task>()

export const store = {
  list(cursor: string | null): Page<Task> {
    const start = cursor ? tasks.findIndex((t) => t.id === cursor) + 1 : 0
    const items = tasks.slice(start, start + PAGE_SIZE)
    const more = start + PAGE_SIZE < tasks.length
    return { items, nextCursor: more ? (items.at(-1)?.id ?? null) : null }
  },
  create(title: string, key: string): Task {
    const replay = byKey.get(key)
    if (replay) return replay
    const task = { id: crypto.randomUUID(), title, done: false, createdAt: new Date().toISOString() }
    tasks.unshift(task)
    byKey.set(key, task)
    return task
  },
  update(id: string, done: boolean): Task {
    const task = tasks.find((t) => t.id === id)
    if (!task) throw new Error('not_found')
    task.done = done
    return task
  },
  remove(id: string) {
    const index = tasks.findIndex((t) => t.id === id)
    if (index !== -1) tasks.splice(index, 1)
  },
}
