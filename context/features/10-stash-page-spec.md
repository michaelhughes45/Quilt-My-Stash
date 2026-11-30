# Stash Page

## Overview

`/stash`: the list of every fabric as cards on phones and a sortable table at ≥900px, with generated swatches, matching the prototype's `pageStash`. Search and filters come in spec 12; sorting by column header is included here.

## Requirements

- Set up **TanStack Query** (first page that loads data): `src/lib/queryClient.ts` creates the `QueryClient` (`retry: 1`, `staleTime` about 30 seconds, `refetchOnWindowFocus` on so the phone catches changes made on the computer) and `QueryClientProvider` wraps the router in `App.tsx`. `src/lib/queryKeys.ts` holds the key factory (`queryKeys.fabrics()`, `queryKeys.projects()`, `queryKeys.project(id)`, `queryKeys.categories()`). Check the installed version's docs first (AGENTS.md).
- Sign out (Menu, spec 07) and any 401 from `src/lib/api.ts` call `queryClient.clear()` before going to `/signin`.
- `useFabrics()` = `useQuery` over `api.get('/api/fabrics')`. Calm loading state, plain error with "Try again" (`refetch`). Keep showing the old list while re-fetching in the background.
- `PageHeading` "My stash" with an **Add fabric** button (→ `/stash/new`). No floating button.
- **Card** (phones): swatch, kind / precut type or name, "collection · maker", category chips, **Have**, **Spoken for** and **Free** with units (`formatQtyUnit`; "None" when nothing is free; fat quarters counted as "12 fat quarters"), project chips with a small projects icon so they differ from category chips by more than colour. Short rows (spoken for more than she has) show "Short by ½ yd" in red text, not colour alone. The card's accessible name is short ("Navy flannel, Yardage · Flannel. Have 3 yd, 2 ½ yd free."). Tap → `/stash/:id`.
- **Table** (≥900px): eight columns so it fits a laptop (fits at 930px): swatch, Fabric (kind underneath), Collection · maker (maker underneath), Categories, Have, Spoken for, Free, Projects; chips wrap. Header buttons sort ascending / descending (`aria-sort`). Kind (precuts grouped by precut type, then yardage by fabric type) and date added are sort options, not columns. Sort kept in the URL (`?sort=kind&dir=asc`). On phones, sort lives in the Filters sheet (spec 12); search and the Filters button share one row so the first card shows without scrolling.
- `src/lib/swatches.ts`: deterministic swatch per fabric (pattern + colours from a hash of its id, as the prototype does), `Swatch` component.
- Empty state: "Your stash is empty. Add your first fabric." with the Add fabric button.
- Triangles quilt photo background.

## Files to Create / Modify

1. `src/pages/Stash.tsx`
2. `src/components/stash/StashCard.tsx`, `StashTable.tsx`, `SortSelect.tsx`, `Swatch.tsx` (+ CSS Modules)
3. `src/hooks/useFabrics.ts`
4. `src/lib/api.ts` (typed fetch wrapper, `ApiError`, clears the query cache on 401), `src/lib/queryClient.ts`, `src/lib/queryKeys.ts`, `src/lib/sortFabrics.ts` (+ test, moves into `filters.ts` in spec 12)
5. `src/App.tsx` (`QueryClientProvider`), `src/components/layout/AppMenu.tsx` (Sign out clears the cache), `package.json` (`@tanstack/react-query`)

## Key Gotchas

- The whole stash is a few hundred rows: no pagination, no per-row requests.
- Use a real `<table>` on desktop for screen readers and the spreadsheet feel Mom knows.

## Testing

1. Unit tests for every sort key, both directions, Kind grouping, ties stable.
2. Demo user: cards at 375px, table at 1280px, light and dark; sort by header and dropdown, URL updates, back button restores it.
3. Going to another tab and back to Stash shows the list at once with no loading state; sign out, sign in as a second user, and the first user's fabric never flashes on screen.
4. Compare with the prototype's Stash page.
5. `npm test`, `npm run build` pass.
