import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'

type Options<TCache, TVariables, TData, TSnapshot> = {
  /** The cached query to edit. Also the mutation key, so settling mutations can see each other. */
  queryKey: QueryKey
  mutationFn: (variables: TVariables) => Promise<TData>
  /** What to remember so this one change can be undone. */
  snapshot: (cache: TCache, variables: TVariables) => TSnapshot
  apply: (cache: TCache, variables: TVariables) => TCache
  /** Undo only this change. Never write the old cache back: other writes may have landed since. */
  revert: (cache: TCache, snapshot: TSnapshot, variables: TVariables) => TCache
  /** Merge the server's answer, for example to swap a temporary id for the real one. */
  confirm?: (cache: TCache, data: TData, variables: TVariables) => TCache
  /** Mutations sharing a scope run one at a time, in order. Use one per record. */
  scope?: string
  onError?: (error: Error, variables: TVariables) => void
}

export function useOptimisticMutation<TCache, TVariables, TData, TSnapshot>(
  options: Options<TCache, TVariables, TData, TSnapshot>,
) {
  const client = useQueryClient()
  const { queryKey, scope } = options
  const edit = (change: (cache: TCache) => TCache) =>
    client.setQueryData<TCache>(queryKey, (cache) => (cache === undefined ? cache : change(cache)))

  return useMutation({
    mutationKey: queryKey,
    mutationFn: options.mutationFn,
    ...(scope && { scope: { id: scope } }),
    onMutate: async (variables: TVariables) => {
      // A refetch already in flight would overwrite the optimistic value with old data.
      await client.cancelQueries({ queryKey })
      const cache = client.getQueryData<TCache>(queryKey)
      if (cache === undefined) return undefined
      const snapshot = options.snapshot(cache, variables)
      edit((current) => options.apply(current, variables))
      return { snapshot }
    },
    onError: (error, variables, context) => {
      if (context) edit((current) => options.revert(current, context.snapshot, variables))
      options.onError?.(error, variables)
    },
    onSuccess: (data, variables) => {
      const { confirm } = options
      if (confirm) edit((current) => confirm(current, data, variables))
    },
    onSettled: () => {
      // Refetch only when the last related write finishes, so an early response
      // cannot undo a newer optimistic value on screen.
      if (client.isMutating({ mutationKey: queryKey }) === 1) {
        return client.invalidateQueries({ queryKey })
      }
    },
  })
}
