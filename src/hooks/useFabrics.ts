import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { queryKeys } from '../lib/queryKeys'
import type { Fabric } from '../types/fabrics'

/** Every fabric she has, newest first. Shared by every page through the query cache. */
export function useFabrics() {
  return useQuery({
    queryKey: queryKeys.fabrics(),
    queryFn: () => api.get<Fabric[]>('/api/fabrics'),
  })
}
