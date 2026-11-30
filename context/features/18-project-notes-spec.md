# Project Notes

## Overview

A list of separate notes on each project page: add, edit in place, delete, newest first.

## Requirements

- Migration `005-notes.sql`: `project_notes` from `context/project-overview.md`, with `project_notes_project` (`project_id, created_at desc`).
- `api/notes.ts`: `GET ?projectId=`, `POST`, `PUT ?id=`, `DELETE ?id=`; body 1–5000; ownership through `projects`; `updated_at` set on edit. Ids validated as UUIDs. 200 notes per project (`limits.ts`) → 400 with a plain message.
- Notes are shown as plain text with line breaks kept (CSS `white-space: pre-wrap`), never as HTML.
- `NotesList` on the project page: "+ Add note" opens a textarea; each note shows its date ("Mar 3", "edited Mar 5"); tapping a note edits it in place (Save / Cancel); Delete behind a `ConfirmSheet`.
- Project text search (spec 14) now includes notes.
- Seed adds the prototype's sample notes.

## Files to Create / Modify

1. `db/migrations/005-notes.sql`, `db/seed.ts`
2. `api/notes.ts` (+ test), `src/lib/validations/notes.ts`
3. `src/components/NotesList.tsx`, `NoteItem.tsx` (+ CSS Modules), `src/pages/ProjectDetail.tsx`

## Testing

1. Add, edit and delete several notes; order and dates right after reload.
2. Another user's note id → 404; non-UUID id → 404; over the note limit → plain message.
3. 375px, light and dark.
4. `npm test`, `npm run build` pass.
