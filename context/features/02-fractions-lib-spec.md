# Fractions Library

## Overview

Pure helpers for typing and showing quantities as fractions, used by every form, list and API handler. No UI.

## Requirements

- `src/lib/fractions.ts`:
  - `parseQty(input: string): number | null` accepts `"2"`, `"1.5"`, `".5"`, `"3/4"`, `"1 1/2"`, `"1-1/2"`, `"1½"`, `"1 ½"`, and the unicode fractions ¼ ½ ¾ ⅛ ⅜ ⅝ ⅞ ⅓ ⅔. Trims whitespace. Returns `null` for empty, negative, `x/0`, or anything unreadable. Max 9999.
  - `formatQty(n: number): string` rounds to the nearest ⅛ and returns `"1 ½"`, `"¾"`, `"2"`, `"0"`. Values that round up become the next whole (`1.97` → `"2"`).
  - `formatQtyUnit(n, unit, precutType?)` → `"1 ½ yd"`, `"1 Charm Pack"`, `"3 Charm Packs"`, `"1 zipper"`; `unitFor(kind)` maps precut → `precuts`, yardage → `yards`.
  - `isWholeNumber(n)`, `qtyEquals(a, b)` and `isPositive(n)` with a 1e-6 tolerance; `roundQty(n)` to 3 decimals (matches `numeric(8,3)`).
  - `QUICK_YARDS = [0.25, 0.5, 0.75, 1]` for `QtyInput`'s buttons.
- Match the prototype's `parseQty` / `fmtNum` behaviour where it already decides something; note any difference in the History entry.

## Files to Create / Modify

1. `src/lib/fractions.ts`
2. `src/lib/fractions.test.ts`

## Key Gotchas

- Floating point: sums of eighths must compare equal (`qtyEquals(0.125 * 8, 1)`).
- Precut counts are whole numbers; `parseQty` doesn't enforce that, the fabric schema does (spec 09).
- No `Intl` or locale formatting: Mom types `.` decimals.

## Testing

1. Table-driven tests for every input form above, the `null` cases and rounding (`0.06`, `0.0625`, `0.9999`, `1.9375`).
2. Unit plurals and precut names.
3. `npm test` passes.

## References

- `prototype/sewing-stash.html` (`parseQty`, `fmtNum`)
- `PLAN.md` (Verification: `1 1/2` → 1.5 → "1 ½")
