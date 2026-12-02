import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { queryKeys } from '../lib/queryKeys'
import type { FabricInput } from '../lib/validations/fabrics'
import { isPositive } from '../lib/fractions'
import type { Fabric } from '../types/fabrics'
import type { Project, ProjectDetail } from '../types/projects'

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

/**
 * What "Add it to my stash" did. The fabric is always added. `detail` is the project after setting
 * it aside; null when there was nothing to set aside (`failed` false) or the request failed (`failed` true).
 */
export interface AddForItemResult {
  fabric: Fabric
  detail: ProjectDetail | null
  failed: boolean
}

/**
 * Add a fabric bought from the shopping list, then set it aside for the item it was bought for
 * (one request after the other). A refused fabric throws like `useSaveFabric`, so the form shows
 * its field errors; if only the setting aside fails, the fabric stays added and `detail` is null.
 */
export function useAddFabricForItem(componentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ input, setAsideQty }: { input: FabricInput; setAsideQty: (f: Fabric) => number }): Promise<AddForItemResult> => {
      const fabric = await api.post<Fabric>('/api/fabrics', input)
      const qty = setAsideQty(fabric)
      if (!isPositive(qty)) return { fabric, detail: null, failed: false }
      try {
        const detail = await api.post<ProjectDetail>('/api/allocations', { componentId, fabricId: fabric.id, qty })
        return { fabric, detail, failed: false }
      } catch {
        return { fabric, detail: null, failed: true }
      }
    },
    onSuccess: ({ fabric, detail }) => {
      updateStash(queryClient, (list) => [fabric, ...list.filter((f) => f.id !== fabric.id)])
      if (detail) {
        queryClient.setQueryData(queryKeys.project(detail.id), detail)
        // The shopping list reads the Projects list: swap the project in now, so the bought line is gone on return.
        const { fabrics: _fabrics, images: _images, ...card } = detail
        queryClient.setQueryData<Project[]>(queryKeys.projects(), (list) => list?.map((p) => (p.id === card.id ? card : p)))
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects() })
    },
  })
}
