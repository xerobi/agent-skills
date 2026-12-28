import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'motion/react'
import { Suspense } from 'react'
import { expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { AddTask } from '#/features/tasks/add-task'
import { TaskList } from '#/features/tasks/task-list'

const api = vi.hoisted(() => ({
  listTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
}))
vi.mock('#/features/tasks/api', () => api)

it('adds a task from the keyboard before the server answers, with no a11y violations', async () => {
  api.listTasks.mockResolvedValue({ items: [], nextCursor: null })
  api.createTask.mockReturnValue(new Promise(() => {}))
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <LazyMotion features={domAnimation}>
        <Suspense>
          <AddTask />
          <TaskList />
        </Suspense>
      </LazyMotion>
    </QueryClientProvider>,
  )
  const input = await screen.findByRole('textbox', { name: 'New task' })
  await userEvent.type(input, 'Write docs{Enter}')

  expect(await screen.findByText('Write docs')).toBeTruthy()
  expect(screen.getByRole('checkbox', { name: 'Mark "Write docs" as done' })).toBeTruthy()
  expect((input as HTMLInputElement).value).toBe('')
  expect((await axe(container)).violations).toEqual([])
})
