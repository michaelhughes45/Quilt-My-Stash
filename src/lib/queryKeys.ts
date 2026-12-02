/**
 * Every query key in the app comes from here, never an inline array, so a change can invalidate
 * exactly what it affects (assigning fabric changes both `fabrics` and `projects`).
 */
export const queryKeys = {
  fabrics: () => ['fabrics'] as const,
  categories: () => ['categories'] as const,
  projects: () => ['projects'] as const,
  project: (id: string) => ['projects', id] as const,
  notes: (projectId: string) => ['projects', projectId, 'notes'] as const,
}
