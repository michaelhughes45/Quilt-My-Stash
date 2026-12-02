import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../lib/api'
import { newerDetail, optimisticChange, TEMP_ID_PREFIX, type AllocationChange } from '../lib/projectCache'
import { queryKeys } from '../lib/queryKeys'
import type { Fabric } from '../types/fabrics'
import type { ProjectDetail } from '../types/projects'

export const DIDNT_SAVE = "That didn't save. Please try again."

/** The words for a failed change: the server's own when it explained (finished project, whole packs), otherwise the plain one. */
export function failedMessage(err: unknown): string {
  return err instanceof ApiError && err.status >= 400 && err.status < 500 ? err.message : DIDNT_SAVE
}

/** What she asks for, as the API call it becomes. */
function send(change: AllocationChange): Promise<ProjectDetail> {
  switch (change.type) {
    case 'add':
      return api.post('/api/allocations', { componentId: change.componentId, fabricId: change.fabricId, qty: change.qty })
    case 'set':
      return api.put(`/api/allocations?id=${encodeURIComponent(change.allocationId)}`, { qty: change.qty })
    case 'remove':
      return api.delete(`/api/allocations?id=${encodeURIComponent(change.allocationId)}`)
  }
}

interface Snapshot {
  detail: ProjectDetail | undefined
  fabrics: Fabric[] | undefined
}

/**
 * Set fabric aside for an item, change the amount, or put it back in the stash. The page and the
 * stash's spoken-for change straight away; if the server refuses or can't be reached, both go back
 * to how they were. Afterwards the project, the Projects list and the stash are fetched again.
 */
export function useAssignFabric(projectId: string) {
  const queryClient = useQueryClient()
  const projectKey = queryKeys.project(projectId)
  const fabricsKey = queryKeys.fabrics()

  return useMutation<ProjectDetail, Error, AllocationChange, Snapshot>({
    mutationFn: send,
    onMutate: async (change) => {
      await Promise.all([queryClient.cancelQueries({ queryKey: projectKey }), queryClient.cancelQueries({ queryKey: fabricsKey })])
      const snapshot: Snapshot = {
        detail: queryClient.getQueryData<ProjectDetail>(projectKey),
        fabrics: queryClient.getQueryData<Fabric[]>(fabricsKey),
      }
      const next = snapshot.detail && optimisticChange(snapshot.detail, snapshot.fabrics, change)
      if (next) {
        queryClient.setQueryData(projectKey, next.detail)
        if (next.fabrics) queryClient.setQueryData(fabricsKey, next.fabrics)
      }
      return snapshot
    },
    onError: (_err, _change, snapshot) => {
      if (!snapshot) return
      queryClient.setQueryData(projectKey, snapshot.detail)
      queryClient.setQueryData(fabricsKey, snapshot.fabrics)
    },
    onSuccess: (detail) => {
      queryClient.setQueryData<ProjectDetail>(projectKey, (current) => newerDetail(current, detail))
    },
    onSettled: () => {
      // The project's key starts with the list's, so this fetches both.
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects() })
      void queryClient.invalidateQueries({ queryKey: fabricsKey })
    },
  })
}

let tempCount = 0

/** A temporary id for fabric set aside before the server has answered. */
export function newTempId(): string {
  tempCount += 1
  return `${TEMP_ID_PREFIX}${tempCount}`
}
