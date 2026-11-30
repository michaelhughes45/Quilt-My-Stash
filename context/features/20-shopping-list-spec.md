# Shopping List

## Overview

`/shopping`: every component across active (planned and in progress) projects that still needs fabric, for use one-handed in a fabric shop. Matches the prototype's `pageShopping`.

## Requirements

- Computed in the browser from the cached `useProjects()` data (no separate endpoint), so it uses the same saved copy as Projects and opens offline once spec 21 is in: for each active project, its components with `stillNeed > 0` or no amount set. If the project list doesn't carry component amounts yet, extend `/api/projects` rather than adding a new request.
- `src/lib/stash.ts` `shoppingList(projects, fabrics)` (pure, tested): grouped by project (name, type, status), each line "Backing: 1 ½ yd" or "Binding: amount not set", plus a **"Your stash is short"** group listing fabrics spoken for more than she has ("Red gingham: ¼ yd more, set aside for Table Runner and Christmas Pillow"). No cross-project totals (two backings are usually two different fabrics).
- Each project heading (on its solid panel) shows **"Goes with"** swatches of the fabric already set aside (background first, up to 6), so she can match in the shop. Size hints under items: backing "For a 60" x 72" quilt." (plus "Wide backing saves piecing." when wider than 42"), binding "To bind a …", batting "To fit …".
- A page subtitle counts what's left ("6 things to pick up…").
- Big rows (≥ 56px) with a tick box. Ticks are remembered on the device only (localStorage, keyed by component id, cleared when the item is covered). "Clear ticks" button.
- A ticked item shows **"Add it to my stash"**: it opens `/stash/new` filled in (yardage or precut from the unit, description "Backing for Sunrise Lap Quilt", the missing amount) with a note "This will be set aside for backing in Sunrise Lap Quilt." Saving adds the fabric, assigns `min(qty, still need)` to that component (one request after the other, or a combined API option if spec 13 allows), clears the tick and returns to the shopping list with "Added, and set aside for …". Offline, the button is disabled with the offline reason.
- Tapping a project name opens its page.
- Empty state: "Nothing to buy. Every project has its fabric."
- Triangles quilt background.

## Files to Create / Modify

1. `src/pages/ShoppingList.tsx`
2. `src/components/shopping/ShoppingGroup.tsx`, `ShoppingRow.tsx` (+ CSS Modules)
3. `src/lib/stash.ts` (+ tests), `src/hooks/useShoppingTicks.ts`

## Testing

1. Unit tests: finished projects excluded, partly covered amounts, blank amounts, the short group (only fabrics with spoken for > qty, with the right amount), size hints.
2. "Add it to my stash" adds the fabric, sets it aside for the item and removes the line.
3. Demo user at 375px, light and dark; ticks survive reload; assigning fabric removes the line.
4. `npm test`, `npm run build` pass.
