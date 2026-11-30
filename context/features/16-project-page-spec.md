# Project Page

## Overview

`/projects/:id`: project info with Start, **Still needed**, **Already have**, editing items and assigning stash fabric with `FabricPicker`, matching the prototype's `pageProject`. Finish is spec 17; photos and notes 18–19 (leave their sections as placeholders).

## Requirements

- **Info**: main photo or placeholder, name, type, status, Start button (Planned → In progress), date started / finished (editable), finished and block size, summary ("Needs: 2 ¼ yd backing, binding · Have: 4 of 6 items"). Edit opens an info sheet (name, sizes, status dropdown, dates).
- **Still needed**: every component not fully covered with the missing amount ("Backing: need 1 ½ yd more"; blank amounts say "amount not set"). An Edit / "+ Add item" mode adds, removes and changes components and their amounts (template rules apply).
- **Assign fabric**: "Assign fabric" on a component opens `FabricPicker` (sheet): searchable list of her stash showing name, collection and free qty ("short by ¼ yd" when spoken for more than she has), then a qty field (fractions, default = still need). Several fabrics can cover one component. Over-assigning is allowed with a plain warning.
- **Already have**: covered components with each fabric and qty in the fabric's own words ("2 packs", "1 ½ yd"); edit qty or Unassign (moves back to Still needed). Partly covered items appear in both lists. If a fabric is short, its item has an amber border and tint and says "Your stash is short by ¼ yd. You have ¾ yd, and 1 yd is set aside across your projects." (Still need itself is unchanged.)
- Still needed and Already have boxes use a full border (amber / line) plus a small square marker and words, never a coloured bar down one side.
- Changes update both lists and the stash's spoken-for straight away: `useMutation` with `onMutate` (cancel in-flight `project(id)` and `fabrics` queries, snapshot them, write the new values into the cache), `onError` (put the snapshots back, plain message "That didn't save. Please try again."), `onSettled` (invalidate `project(id)`, `projects` and `fabrics`).
- `useProject(id)` = `useQuery` on `queryKeys.project(id)`; it can start from the matching card in the cached `projects` list (`placeholderData`) so the page opens instantly from Projects.
- Delete project behind a `ConfirmSheet`.
- Not found / another user's id → friendly "We couldn't find that project" with a link to Projects.

## Files to Create / Modify

1. `src/pages/ProjectDetail.tsx`
2. `src/components/projects/ProjectInfo.tsx`, `InfoSheet.tsx`, `StillNeededList.tsx`, `AlreadyHaveList.tsx`, `EditItems.tsx`, `src/components/FabricPicker.tsx` (+ CSS Modules)
3. `src/hooks/useProject.ts`, `src/hooks/useAssignFabric.ts` (assign / change amount / unassign mutations)

## Testing

1. Assign more than a fabric has: "Short by …" shows on the stash and the amber note on Already have, both project names on the fabric.
2. Start sets date started to today; moving back to Planned clears it.
3. Partly covered component in both lists; Unassign moves it back.
4. With `/api/allocations` failing (blocked in DevTools so it errors), assigning fabric shows the change, then puts it back with the plain message; nothing is left half-changed on the stash.
5. 375px and 1280px, light and dark; compare with the prototype.
6. `npm test`, `npm run build` pass.
