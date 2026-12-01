import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { queryKeys } from '../lib/queryKeys'
import type { FabricInput } from '../lib/validations/fabrics'
import type { Fabric } from '../types/fabrics'

/**
 * Saving or deleting a fabric changes the stash list and the category counts. The list is updated
 * from the server's answer at once, so the stash never shows the old fabric, then both are fetched
 * again in the background (not awaited, so the form moves back to the stash straight away).
 */
function updateStash(queryClient: QueryClient, change: (list: Fabric[]) => Fabric[]) {
  queryClient.setQueryData<Fabric[]>(queryKeys.fabrics(), (list) => (list ? change(list) : list))
  void queryClient.invalidateQueries({ queryKey: queryKeys.fabrics() })
  void queryClient.invalidateQueries({ queryKey: queryKeys.categories() })
}

/** Add a fabric (no `id`) or save changes to one. */
export function useSaveFabric(id: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: FabricInput) =>
      id ? api.put<Fabric>(`/api/fabrics?id=${encodeURIComponent(id)}`, input) : api.post<Fabric>('/api/fabrics', input),
    onSuccess: (saved) =>
      updateStash(queryClient, (list) =>
        list.some((f) => f.id === saved.id) ? list.map((f) => (f.id === saved.id ? saved : f)) : [saved, ...list],
      ),
  })
}

export function useDeleteFabric(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.delete<{ id: string }>(`/api/fabrics?id=${encodeURIComponent(id)}`),
    onSuccess: () => updateStash(queryClient, (list) => list.filter((f) => f.id !== id)),
  })
}
