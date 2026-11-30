# Stash Search and Filters

## Overview

The shared `FilterBar` and pure filter/sort functions for the stash: text search, a Filters sheet, sort, and removable chips, all kept in the URL. Projects reuse it in spec 14.

## Requirements

- `src/lib/filters.ts` (pure, unit-tested):
  - `filterFabrics(fabrics, filters)`; text search across name, precut type, collection, maker, categories and notes (case-insensitive, all words must match).
  - Filters: kind, precut type, categories (any of), maker, qty ≥ / ≤ (fractions via `parseQty`), how much (Any / Has some free / Short, one choice), used in a project / not used, date added from–to. "Short" means spoken for > qty (the UI never says "over-committed").
  - `sortFabrics` moves here from spec 10.
  - `fabricFiltersFromParams(URLSearchParams)` / `toParams(filters)`; bad values are dropped, never thrown.
- `FilterBar`: search box (debounced ~200ms) and a "Filters" button with a count on **one row** (no wrapping on phones); the sort select joins the row from 620px. Chips for each active filter with a remove button, "Clear all".
- `FilterSheet` titled "Sort and filter": Sort by (with a reverse-order button), Kind, Category (multi-select from her categories), then the rest (precut type, maker, how much, projects, qty, dates) inside a `<details>` "More filters" that starts open when any of them is set. Toggle chips are at least 44px tall. "Show N fabrics" and "Clear" at the bottom.
- Results count ("12 fabrics"); a filtered-empty state: "No fabric matches. Clear filters".

## Files to Create / Modify

1. `src/lib/filters.ts` (+ `filters.test.ts`), `src/hooks/useUrlFilters.ts`
2. `src/components/FilterBar.tsx`, `src/components/stash/StashFilterSheet.tsx`, `src/components/FilterChips.tsx` (+ CSS Modules)
3. `src/pages/Stash.tsx`

## Key Gotchas

- `replace` the history entry while typing in search; push for filter and sort changes so Back steps through them.
- Keep `FilterBar` generic (fields passed in) so projects can reuse it.

## Testing

1. `filters.test.ts` covers the `PLAN.md` cases: category filter, kind filter, qty ≥ 1 ½, a text search that matches a category, sort by date added.
2. Browser: filters persist on reload and through the fabric form and back; chips remove one filter.
3. 375px and 1280px, light and dark.
4. `npm test`, `npm run build` pass.
