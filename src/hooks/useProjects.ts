import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { queryKeys } from '../lib/queryKeys'
import type { Project } from '../types/projects'

/** Every project she has, with its items and fabric set aside. Shared by Projects and Shopping. */
export function useProjects() {
  return useQuery({
    queryKey: queryKeys.projects(),
    queryFn: () => api.get<Project[]>('/api/projects'),
  })
}
