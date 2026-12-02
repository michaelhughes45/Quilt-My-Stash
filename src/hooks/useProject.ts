import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { queryKeys } from '../lib/queryKeys'
import type { Fabric } from '../types/fabrics'
import type { Project, ProjectDetail } from '../types/projects'

/**
 * One project with the fabrics set aside for it and its photos. Opened from Projects, it starts from that card
 * (and the stash's copy of its fabrics) so the page shows at once, then loads the full copy.
 */
export function useProject(id: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: queryKeys.project(id),
    queryFn: () => api.get<ProjectDetail>(`/api/projects?id=${encodeURIComponent(id)}`),
    placeholderData: (): ProjectDetail | undefined => {
      const card = queryClient.getQueryData<Project[]>(queryKeys.projects())?.find((p) => p.id === id)
      if (!card) return undefined
      const used = new Set(card.components.flatMap((c) => c.allocations.map((a) => a.fabricId)))
      const fabrics = queryClient.getQueryData<Fabric[]>(queryKeys.fabrics())?.filter((f) => used.has(f.id)) ?? []
      // Photos come with the full copy; until then the page shows the main photo only.
      return { ...card, fabrics, images: [] }
    },
  })
}
