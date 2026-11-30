# New Project Form

## Overview

`/projects/new`: pick the type from a dropdown and fill in every component for that type as a checklist with amounts, matching the prototype's `pageNewProject` and the `PLAN.md` "New project form" decision.

## Requirements

- Name, type dropdown (`PROJECT_TYPES`), finished size (required), block size (only for types that allow it).
- Picking a type lists every component in `templateFor(type)`: required ones ticked and locked (with "Needed" text), optional ones unticked. Each ticked item has an amount (`QtyInput`, blank allowed) and a unit select (default from `COMPONENTS`).
- Types that allow "other" show "+ Add another item" (named rows, removable).
- Changing type keeps amounts for components the new type also has.
- Save → `POST /api/projects` → the new project page; status Planned.
- Validation errors inline; leaving with changes asks in a `ConfirmSheet`.

## Files to Create / Modify

1. `src/pages/NewProject.tsx`
2. `src/components/projects/ComponentChecklist.tsx`, `ComponentRow.tsx`, `UnitSelect.tsx` (+ CSS Modules)
3. `src/lib/validations/projects.ts` (form schema shared with the API)

## Testing

1. Each type shows the right checklist (quilt, runner, pillow, bag with zipper and other rows, Other with all optional).
2. Create a quilt with blank amounts; required components exist on the project page.
3. 375px, light and dark, keyboard only.
4. `npm test`, `npm run build` pass.
