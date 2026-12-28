import { infiniteQueryOptions } from '@tanstack/react-query'
import { listTasks } from './api'

/** Every task query key starts from `all`, so one call can invalidate the feature. */
export const taskKeys = {
  all: ['tasks'] as const,
  list: () => [...taskKeys.all, 'list'] as const,
}

export const tasksQuery = () =>
  infiniteQueryOptions({
    queryKey: taskKeys.list(),
    queryFn: ({ pageParam }) => listTasks({ data: { cursor: pageParam } }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  })
