import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { queryKeys } from '../lib/queryKeys'
import type { Category } from '../types/fabrics'

/** Her categories with how many fabrics use each, for the category picker and (spec 12) filters. */
export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories(),
    queryFn: () => api.get<Category[]>('/api/categories'),
  })
}
