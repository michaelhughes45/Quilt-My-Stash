# Landing Page

## Overview

The public Welcome page at `/`: the eye-catching hero, the four "A look inside" cards and the install tip, as decided in `PLAN.md` (Landing & sign-in).

## Requirements

- Signed-in visitors are sent to `/stash`; everyone else sees the page over the navy flower quilt photo.
- **Hero card**: bunting of triangle flags cut from swatch patterns, sagging in a curve and swaying; a very large Young Serif "Quilt My Stash" with a rust running stitch that sews itself in underneath; the one sentence from the prototype; big **Sign in** / **Create account** buttons side by side even at 375px; three dashed-outline tags ("Precuts & yardage", "Fractions like 1 ¾ yd", "Works on your phone").
- **"A look inside"**: four cards with one shared layout and the same size (stitched outline, 170px picture area, one-line heading, up to three lines of text), built from the prototype's sample data:
  - Every fabric you own: a fan of swatches; tapping one lifts it and shows how much she has and how much is free
  - Plan your quilts: patchwork with a progress bar that fills in
  - Take the list to the shop: ruled notepad, tickable for show, nothing saved
  - Photos and notes: a quilt photo with a note
- Cards fade up as they scroll in; one column on phones, two at ≥760px.
- Install tip for **both Android and iPhone**, showing the steps for the phone it's opened on (both on a computer): Android "In Chrome, tap ⋮ → Install app"; iPhone "In Safari, tap Share → Add to Home Screen". Spec 21 adds a real Install app button on Android.
- `prefers-reduced-motion`: bunting, stitch and fade-up all stop.

## Files to Create / Modify

1. `src/pages/Landing.tsx`
2. `src/components/landing/Bunting.tsx`, `HeroCard.tsx`, `PeekCard.tsx`, `PeekStash.tsx`, `PeekProject.tsx`, `PeekShopping.tsx`, `PeekNotes.tsx` (+ CSS Modules)
3. `src/lib/swatches.ts` (first version: `swatchCss(pattern, c1, c2)` and `patchwork(swatches)` ported from the prototype; spec 10 extends it)
4. `src/lib/sampleData.ts`: the static sample used by the peek cards

## Key Gotchas

- This is the one place the app shows off; everything else stays plain. Keep the copy short and in plain words, no em dashes.
- Use `IntersectionObserver` for the fade-up, not scroll listeners.

## Testing

1. 375px and 1280px, light and dark: hero buttons side by side, cards equal size, text readable over the photo.
2. Reduced motion (emulated): nothing moves.
3. Signed in → `/` goes to `/stash`.
4. Compare with the prototype's `pageLanding`.
