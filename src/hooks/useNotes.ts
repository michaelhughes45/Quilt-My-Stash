import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../lib/api'
import { queryKeys } from '../lib/queryKeys'
import type { Note } from '../types/notes'

/** A project's notes, newest first. */
export function useNotes(projectId: string) {
  return useQuery({
    queryKey: queryKeys.notes(projectId),
    queryFn: () => api.get<Note[]>(`/api/notes?projectId=${encodeURIComponent(projectId)}`),
  })
}

export type NoteChange =
  | { type: 'add'; body: string }
  | { type: 'edit'; noteId: string; body: string }
  | { type: 'delete'; noteId: string }

/**
 * Add, change or delete a note. The answer goes straight into the notes list; then the project
 * (its "Last updated") and the Projects list (the search reads notes) are fetched again.
 */
export function useNoteChange(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (change: NoteChange): Promise<Note | { id: string }> => {
      if (change.type === 'add') return api.post<Note>('/api/notes', { projectId, body: change.body })
      const path = `/api/notes?id=${encodeURIComponent(change.noteId)}`
      return change.type === 'edit' ? api.put<Note>(path, { body: change.body }) : api.delete<{ id: string }>(path)
    },
    onSuccess: (answer, change) => {
      queryClient.setQueryData<Note[]>(queryKeys.notes(projectId), (list = []) => {
        if (change.type === 'delete') return list.filter((n) => n.id !== change.noteId)
        const note = answer as Note
        if (change.type === 'add') return [note, ...list.filter((n) => n.id !== note.id)]
        return list.map((n) => (n.id === note.id ? note : n))
      })
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects(), exact: true })
      void queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId), exact: true })
    },
    // The note (or project) is gone, perhaps deleted in another tab: fetch the list again.
    onError: (err) => {
      if (err instanceof ApiError && err.status === 404) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.notes(projectId), exact: true })
      }
    },
  })
}
