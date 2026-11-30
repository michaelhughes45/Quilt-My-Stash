# Finish Project

## Overview

The Finish button and `POST /api/projects?id=…&action=finish`: deduct the fabric from the stash in one transaction and show what happened, exactly as `PLAN.md` "Spoken-for vs. stash deduction" describes.

## Requirements

- Pure planner `src/lib/finish.ts` `planFinish(project, fabrics, otherAllocations)` → the deductions, fabrics to delete, other projects' allocations to remove, snapshots and a report. Ports the prototype's `finishProject`. Thoroughly unit-tested.
- Handler runs inside `withTransaction`, re-reading rows `for update`:
  1. For each allocation subtract `min(allocated, fabric.qty)`; qty never below 0. Two components using the same fabric deduct in order from what's left.
  2. Save `qty_deducted` and `fabric_snapshot` ("Charm Pack · Laguna Sunrise") on each allocation.
  3. Delete fabrics that reach 0 (allocations keep history via `ON DELETE SET NULL`).
  4. Remove the deleted fabrics' allocations from other active projects.
  5. Status Finished, `date_finished = today`.
  Returns the report. Refuses (409) if the project is already finished, so a double tap can't deduct twice.
- Re-opening a finished project (status back to In progress) does **not** restore fabric; its confirm says so.
- UI: Finish (rust button) → `ConfirmSheet` (rust confirm button) showing, in order:
  - an amber "Still needed: ½ yd binding" box when any component isn't covered ("That's fine if you used fabric that isn't in your stash. Otherwise, pick it from your stash first."); finishing is still allowed
  - what will be used ("2 yd of Navy flannel → 1 yd left", "… → used up, removed from stash")
  - which fabric is short, so only what she has comes out
  - "This can't be undone. If you move it back to in progress later, the fabric won't come back to your stash."
- **Finished screen** (`FinishedSheet`, matches the prototype's `finishedSheet`):
  - a celebration picture: the main photo (fades and sharpens in) or the project's patchwork, whose squares are laid down from the top-left corner (stagger by diagonal index), then a rust running-stitch binding is drawn around the edge (SVG mask path animated with `stroke-dashoffset`, `pathLength="1"`), then a "Finished · Nov 25, 2026" quilt label is sewn on. About 3 seconds; static with `prefers-reduced-motion`. Give the picture box `flex: none` so it can't collapse inside the scrolling sheet.
  - "Sunrise Lap Quilt is done!", "Took about 2 months · 60" x 72""
  - "What changed in your stash", one sentence shape per line: "Used 1 ½ yd of Navy flannel. 1 ½ yd left.", "Used 2 packs of Charm Pack – Laguna Sunrise. All used up, so it's off your stash.", "Stars & Stripes was also set aside for Table Runner (binding). That item is back on Still needed."
  - "Add a photo of the finished quilt?" (wired in spec 19; "Maybe later" for now), hidden when there's already a main photo ("Done" instead).
- Finished projects show their fabric by snapshot name.
- Finish is a `useMutation` with **no** optimistic update (the server decides what was used). On success it invalidates `project(id)`, `projects` and `fabrics`, so the stash, the other projects and the shopping list are right the next time she opens them.

## Files to Create / Modify

1. `src/lib/finish.ts` (+ `finish.test.ts`)
2. `api/projects.ts` (finish action) (+ test with a mocked transaction)
3. `src/components/projects/FinishSheet.tsx`, `FinishedSheet.tsx`, `FinishReport.tsx` (+ CSS Modules)

## Key Gotchas

- Everything in one transaction; any failure rolls back all of it.
- Run `stash-math-reviewer` before completing.

## Testing

1. The `PLAN.md` scenario as a unit test **and** once against the Neon `development` branch: A 3 yd with 1 ½ to P1; B 1 Charm Pack with 1 to P1 and 1 to P2; C 2 with 5 to P1. Finish P1 → A is 1 ½; B deleted and P2's item back in Still needed; C deducted 2 and deleted; P1 shows all three by snapshot; spoken-for right before and after.
2. Double Finish → second refused, stash unchanged.
3. 375px, light and dark.
4. `npm test`, `npm run build` pass.
