import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCreateTask, useDeleteTask, useToggleTask } from '#/features/tasks/mutations'
import { taskKeys } from '#/features/tasks/queries'
import type { Task } from '#/types/task'
import { allItems, type Pages } from '#/utils/pages'

const api = vi.hoisted(() => ({
  listTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
}))
vi.mock('#/features/tasks/api', () => api)

/** A promise the test settles by hand, to control the order of responses. */
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((a, b) => {
    resolve = a
    reject = b
  })
  return { promise, resolve, reject }
}

const task = (id: string, done = false): Task => ({ id, title: id, done, createdAt: '2026-01-01' })
let client: QueryClient
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
)
const rows = () => allItems(client.getQueryData<Pages<Task>>(taskKeys.list())!)

beforeEach(() => {
  vi.resetAllMocks()
  client = new QueryClient({ defaultOptions: { mutations: { retry: 0 } } })
  client.setQueryData(taskKeys.list(), {
    pages: [{ items: [task('a'), task('b'), task('c')], nextCursor: null }],
    pageParams: [null],
  })
})

describe('create', () => {
  it('shows the row at once, then swaps in the server row', async () => {
    const reply = deferred<Task>()
    api.createTask.mockReturnValue(reply.promise)
    const { result } = renderHook(useCreateTask, { wrapper })
    act(() => result.current.mutate({ title: 'new', idempotencyKey: 'k1' }))
    await waitFor(() => expect(rows()[0]).toMatchObject({ id: 'temp-k1', title: 'new' }))
    await act(async () => reply.resolve(task('server')))
    await waitFor(() => expect(rows().map((t) => t.id)).toEqual(['server', 'a', 'b', 'c']))
  })

  it('removes only its own row when it fails', async () => {
    const first = deferred<Task>()
    const second = deferred<Task>()
    api.createTask.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const { result } = renderHook(useCreateTask, { wrapper })
    act(() => result.current.mutate({ title: 'one', idempotencyKey: 'k1' }))
    act(() => result.current.mutate({ title: 'two', idempotencyKey: 'k2' }))
    await waitFor(() => expect(rows()).toHaveLength(5))
    await act(async () => first.reject(new Error('offline')))
    await waitFor(() => expect(rows().map((t) => t.title)).toEqual(['two', 'a', 'b', 'c']))
  })
})

describe('update', () => {
  it('rolls back when the server rejects it', async () => {
    const reply = deferred<Task>()
    api.updateTask.mockReturnValue(reply.promise)
    const { result } = renderHook(() => useToggleTask('a'), { wrapper })
    act(() => result.current.mutate(true))
    await waitFor(() => expect(rows()[0]?.done).toBe(true))
    await act(async () => reply.reject(new Error('nope')))
    await waitFor(() => expect(rows()[0]?.done).toBe(false))
  })

  it('keeps a newer click when an older one fails, and sends them in order', async () => {
    const first = deferred<Task>()
    const second = deferred<Task>()
    api.updateTask.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const { result } = renderHook(() => useToggleTask('a'), { wrapper })
    act(() => result.current.mutate(true))
    await waitFor(() => expect(rows()[0]?.done).toBe(true))
    act(() => result.current.mutate(false))
    await waitFor(() => expect(rows()[0]?.done).toBe(false))
    expect(api.updateTask).toHaveBeenCalledTimes(1)
    await act(async () => first.reject(new Error('nope')))
    expect(rows()[0]?.done).toBe(false)
    await waitFor(() => expect(api.updateTask).toHaveBeenCalledTimes(2))
    await act(async () => second.resolve(task('a', false)))
  })
})

describe('delete', () => {
  it('puts the row back in its old place, keeping other deletes', async () => {
    const first = deferred<void>()
    const second = deferred<void>()
    api.deleteTask.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const { result } = renderHook(useDeleteTask, { wrapper })
    act(() => result.current.mutate(task('b')))
    await waitFor(() => expect(rows()).toHaveLength(2))
    act(() => result.current.mutate(task('a')))
    await waitFor(() => expect(rows()).toHaveLength(1))
    await act(async () => first.reject(new Error('nope')))
    await waitFor(() => expect(rows().map((t) => t.id)).toEqual(['b', 'c']))
    await act(async () => second.reject(new Error('nope')))
    await waitFor(() => expect(rows().map((t) => t.id)).toEqual(['a', 'b', 'c']))
  })
})
