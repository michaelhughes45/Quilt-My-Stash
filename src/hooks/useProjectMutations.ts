import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { queryKeys } from '../lib/queryKeys'
import type { ProjectCreateInput } from '../lib/validations/projects'
import type { Project, ProjectDetail } from '../types/projects'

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
      const card: Project & { fabrics?: unknown } = { ...detail }
      delete card.fabrics
      queryClient.setQueryData<Project[]>(queryKeys.projects(), (list) => (list ? [card, ...list] : list))
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects(), exact: true })
    },
  })
}
