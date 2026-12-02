import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { queryKeys } from '../lib/queryKeys'
import { newerDetail } from '../lib/projectCache'
import type { ComponentInput, ComponentUpdate, ProjectCreateInput, ProjectUpdateInput } from '../lib/validations/projects'
import type { FinishResult, Project, ProjectDetail } from '../types/projects'

/**
 * Create a project. The answer is the whole project page's data, so it goes straight into the
 * `project(id)` cache and the top of the Projects list; then the list is fetched again in the
 * background.
 */
export function useCreateProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProjectCreateInput) => api.post<ProjectDetail>('/api/projects', input),
    onSuccess: (detail) => {
      queryClient.setQueryData<ProjectDetail>(queryKeys.project(detail.id), detail)
      const card: Project & { fabrics?: unknown; images?: unknown } = { ...detail }
      delete card.fabrics
      delete card.images
      queryClient.setQueryData<Project[]>(queryKeys.projects(), (list) => (list ? [card, ...list] : list))
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects(), exact: true })
    },
  })
}

/**
 * After a change on the project page: the answer is the whole project, so it goes straight into
 * `project(id)`; the Projects list (its card) and the stash (spoken for) are fetched again.
 */
export function useProjectAnswer() {
  const queryClient = useQueryClient()
  return (detail: ProjectDetail) => {
    queryClient.setQueryData<ProjectDetail>(queryKeys.project(detail.id), (current) => newerDetail(current, detail))
    void queryClient.invalidateQueries({ queryKey: queryKeys.projects(), exact: true })
    void queryClient.invalidateQueries({ queryKey: queryKeys.fabrics() })
  }
}

/** Info, status and dates (also Start project). */
export function useUpdateProject(id: string) {
  const onSuccess = useProjectAnswer()
  return useMutation({
    mutationFn: (input: ProjectUpdateInput) => api.put<ProjectDetail>(`/api/projects?id=${encodeURIComponent(id)}`, input),
    onSuccess,
  })
}

export type ItemChange =
  | { type: 'add'; input: ComponentInput }
  | { type: 'update'; componentId: string; input: ComponentUpdate }
  | { type: 'remove'; componentId: string }

/** Edit items: add one the type allows, change an amount, unit or name, or remove one. */
export function useEditItems(projectId: string) {
  const onSuccess = useProjectAnswer()
  return useMutation({
    mutationFn: (change: ItemChange): Promise<ProjectDetail> => {
      if (change.type === 'add') return api.post('/api/components', { projectId, ...change.input })
      const path = `/api/components?id=${encodeURIComponent(change.componentId)}`
      return change.type === 'update' ? api.put(path, change.input) : api.delete(path)
    },
    onSuccess,
  })
}

/**
 * Delete a project. The page moves to Projects first and then calls `forget()`, so the open page
 * never fetches the deleted project again (that would flash "We couldn't find that project").
 */
export function useDeleteProject(id: string) {
  const queryClient = useQueryClient()
  return {
    ...useMutation({
      mutationFn: () => api.delete<{ id: string }>(`/api/projects?id=${encodeURIComponent(id)}`),
    }),
    forget: () => {
      queryClient.setQueryData<Project[]>(queryKeys.projects(), (list) => list?.filter((p) => p.id !== id))
      queryClient.removeQueries({ queryKey: queryKeys.project(id), exact: true })
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects(), exact: true })
      void queryClient.invalidateQueries({ queryKey: queryKeys.fabrics() })
    },
  }
}

/**
 * Finish project: no optimistic update, because the server decides what was used. The answer's
 * project goes into `project(id)`; then every project (other projects may have lost fabric, and
 * the shopping list reads them) and the stash are fetched again.
 */
export function useFinishProject(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (today: string) =>
      api.post<FinishResult>(`/api/projects?id=${encodeURIComponent(id)}&action=finish`, { today }),
    onSuccess: (result) => {
      queryClient.setQueryData<ProjectDetail>(queryKeys.project(id), result.project)
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.fabrics() })
    },
    // Already finished elsewhere (409), or deleted: show the project as it is now.
    onError: () => void queryClient.invalidateQueries({ queryKey: queryKeys.project(id), exact: true }),
  })
}
