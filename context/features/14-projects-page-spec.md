# Projects Page

## Overview

`/projects`: project cards with the **Ongoing | Finished** toggle, `FilterBar` and "+ New project", matching the prototype's `pageProjects`.

## Requirements

- Toggle as joined plain buttons, kept in the URL (`?view=ongoing|finished`, default ongoing). Ongoing = planned + in progress.
- Cards in a responsive grid (1 column on phones, 2–3 wider): main photo or the patchwork placeholder of its assigned fabrics' swatches, name, type badge (rust), status pill, dates ("Started Mar 3" / "Finished Nov 12").
  - Ongoing: progress bar with text ("4 of 6 items have fabric") and "Still need: backing, binding".
  - Finished: how long it took ("Took 3 months").
- `filterProjects` / `sortProjects` in `src/lib/filters.ts`: text search across name, type, notes text (once notes exist) and fabric names; filters status, type, started from–to, finished from–to, has shortfall; sort by name, date started, date finished, last updated, type. Reuse `FilterBar`: search and "Filters" on one row; status, "Still needs fabric", type and sort go in `ProjectFilterSheet` ("Sort and filter"), with removable chips for the active ones, so the first card shows without scrolling at 375px.
- Card placeholder with no photo is a short patchwork strip (about 104px, 10 × 2 squares), not a 16:9 block; photos stay 16:9. Card titles are `h2` (no skipped heading levels).
- Empty states per view with "Create your first project".
- Navy flower quilt background.

## Files to Create / Modify

1. `src/pages/Projects.tsx`
2. `src/components/projects/ProjectCard.tsx`, `ProjectFilterSheet.tsx`, `ViewToggle.tsx`, `ProgressBar.tsx` (+ CSS Modules)
3. `src/lib/filters.ts` (+ tests), `src/lib/swatches.ts` (`patchwork`), `src/lib/dates.ts` (`formatDuration`), `src/hooks/useProjects.ts`

## Testing

1. Filter tests include the finished-date range from `PLAN.md`.
2. Demo user at 375px and 1280px, light and dark; toggle and filters survive reload and Back.
3. Compare with the prototype.
4. `npm test`, `npm run build` pass.
