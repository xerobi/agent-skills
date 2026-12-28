import { MutationCache, QueryClient } from '@tanstack/react-query'
import { GC_TIME, STALE_TIME } from '#/constants/query'

/**
 * Create one per request. A module-level client on a server would share one user's
 * cached data with the next.
 */
export const createQueryClient = () =>
  new QueryClient({
    mutationCache: new MutationCache(),
    defaultOptions: {
      queries: { staleTime: STALE_TIME.default, gcTime: GC_TIME, retry: 2 },
      // Writes are not retried blindly. Retry is offered to the user with the same idempotency key.
      mutations: { retry: 0 },
    },
  })
