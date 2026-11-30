# Fabric Form

## Overview

Add, edit and delete a fabric at `/stash/new` and `/stash/:id`, with the `QtyInput` and `CategoryInput` components, matching the prototype's `pageFabric`.

## Requirements

- **Precut or Yardage** as joined plain buttons at the top.
  - Precut: precut type dropdown (`PRECUT_TYPES` from the prototype plus "Something else…" → a text field), whole-number count with − / + buttons.
  - Yardage: name/description, `QtyInput` (accepts fractions, quick buttons ¼ ½ ¾ 1, shows the parsed value as "1 ½ yd" under the field, error "Type an amount like 1 1/2 or 0.75").
- Fabric type (optional, suggestions: cotton, flannel, minky, …), collection, maker, notes. Collection and Maker are one pair in the same order for precut and yardage. The yardage quick buttons (+¼ +½ +¾ +1 Clear) sit in one row of five.
- `CategoryInput`: chips with remove buttons; typing autocompletes from her categories; Enter or "Add" creates a new one on save.
- Date added (native date input, defaults to `localToday()`).
- Edit only: "Used in" list of the projects this fabric is assigned to (empty until spec 13), and **Delete** behind a `ConfirmSheet` ("Delete navy flannel? This can't be undone.").
- Validation with the shared `fabricSchema`; field errors under each field (`aria-invalid`, `aria-describedby` linked only while the error shows), and after a failed save the cursor moves to the first bad field; server errors as a toast.
- Save → back to `/stash` keeping its filters and sort; toast "Saved".

## Files to Create / Modify

1. `src/pages/FabricForm.tsx`
2. `src/components/QtyInput.tsx`, `src/components/CategoryInput.tsx`, `src/components/stash/KindToggle.tsx` (+ CSS Modules)
3. `src/hooks/useCategories.ts`, `src/hooks/useForm.ts` (schema-driven field errors)

## Key Gotchas

- `QtyInput` keeps the text she typed ("1 1/2"), not the number, until save; parse with `parseQty` only.
- Big inputs (≥ 48px) and `inputmode="decimal"` is wrong for fractions (no space or slash): use `inputmode="text"` with a hint.
- Switching kind keeps shared fields and clears the qty.

## Testing

1. Add a precut and a yardage fabric with a new category; edit; delete with the confirm sheet.
2. Bad amounts show the plain error; precut rejects ½.
3. 375px, light and dark, keyboard only.
4. `npm test`, `npm run build` pass.
