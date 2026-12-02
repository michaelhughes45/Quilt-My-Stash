/** One note on a project (GET /api/notes?projectId=). Plain text; line breaks kept. */
export interface Note {
  id: string
  projectId: string
  body: string
  /** ISO timestamps. Shown as the browser's local day ("Mar 3", "edited Mar 5"). */
  createdAt: string
  updatedAt: string
}
