# Projects Backend

## Overview

Projects, their components and fabric allocations in the database, the type templates, the `fabric_summary` view, automatic dates, and the `/api/projects`, `/api/components` and `/api/allocations` functions. Finish comes in spec 17; notes and images in 18–19. No UI.

## Requirements

- Migration `004-projects.sql`: `projects`, `project_components`, `allocations` and the `fabric_summary` view from `context/project-overview.md`, with the foreign-key indexes (`projects_user`, `project_components_project`, `allocations_component`, `allocations_fabric`).
  - Run `EXPLAIN` on `select * from fabric_summary where user_id = $1` on the development branch. If the `user_id` filter isn't applied before the aggregate (the plan sums every user's allocations), rewrite the view with a lateral subquery per fabric. Record the result in the History entry. (`project_notes` / `project_images` and `main_image_id`'s FK come later.)
- `src/lib/projectTypes.ts`: `COMPONENTS` (key, label, default unit) and `PROJECT_TYPES` (quilt, runner, pillow, bag, other) as plain config, matching the `PLAN.md` table and the prototype's `COMP` / `TYPES`: required / optional / not allowed per component, `blockSize` allowed or not, bag allows repeatable "other", "Other" type has everything optional. `templateFor(type)` (+ tests).
- `src/lib/stash.ts` (pure): `assignedQty(component)`, `stillNeed(component)` = `max(0, needed − assigned)`, `isCovered`, `projectProgress` ("4 of 6 items have fabric"), `stillNeedLabels`.
- `src/lib/projectDates.ts` (pure): `applyStatusChange(project, newStatus, today)` → `date_started` set if empty on In progress, `date_finished` set on Finished, later dates cleared when moving back (+ tests).
- `api/projects.ts`: `GET` list (cards: progress, still-need labels, dates, main image URL later); `GET ?id=` detail (components with allocations and each allocated fabric's summary); `POST` create with components in one transaction (validated against the template: required ones present, no disallowed ones); `PUT ?id=` info and status (dates via `applyStatusChange`, hand-edited dates allowed); `DELETE ?id=`.
- `api/components.ts`: add / update (qty needed, unit, label) / delete, checked against the template; ownership through `projects`.
- `api/allocations.ts`: create (fabric and component must both belong to the user; qty > 0; may exceed available), update qty, delete.
- `api/fabrics.ts` now reads from `fabric_summary` (`spokenFor`, `projectNames`, `available`, `overCommitted`). Deleting a fabric that is assigned to active projects is allowed (allocations' `fabric_id` set null and the allocation removed for non-finished projects, in one transaction); the form's confirm says so.
- Every request carries `today` where dates may change; validated `YYYY-MM-DD`.
- `GET /api/projects` builds every card in one query (no query per project).
- **Account limits**: 500 projects per account, 50 items (components) per project → 400 with a plain message.
- **Function count:** Vercel Hobby limits functions per deployment (check the current number). If `api/` would go over it with notes, images and upload still to come, merge `components` and `allocations` into `projects.ts` (`?resource=` or `?action=`) now, and update `context/project-overview.md`.
- Seed adds the prototype's sample projects and allocations.

## Files to Create / Modify

1. `db/migrations/004-projects.sql`, `db/seed.ts`
2. `src/lib/projectTypes.ts`, `src/lib/stash.ts`, `src/lib/projectDates.ts` (+ tests)
3. `api/projects.ts`, `api/components.ts`, `api/allocations.ts`, `api/fabrics.ts` (+ tests), `api/_lib/rows.ts`
4. `src/types/projects.ts`, `src/lib/validations/projects.ts`

## Key Gotchas

- Child rows are owned through their parent: every component/allocation query joins `projects` and filters `user_id`.
- Spoken for excludes finished projects; finished allocations keep their history.
- Run `stash-math-reviewer` before completing.

## Testing

1. Handler tests: template validation, cross-user fabric on an allocation → 404, over-allocation allowed, status changes set/clear dates, 401/403/404 everywhere (including non-UUID ids), project and item limits.
2. Seeded data: `GET /api/fabrics` shows spoken-for > qty and both project names on a fabric used twice.
3. `npm test`, `npm run build` pass.
