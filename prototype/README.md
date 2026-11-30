# Quilt My Stash — clickable prototype

A front-end-only prototype for showing Mom the design and getting her feedback. It has **no backend**. Sample data lives in the page, and any changes are saved only in the viewer's browser (localStorage). "Reset sample data" in the pink bar puts the sample data back.

- **File:** `sewing-stash.html` holds all the CSS and JS inline, with no build step. The quilt photos used as page backgrounds are in `images/`.
- **Shared link:** https://claude.ai/artifact/Jmx6rfNaHqQBHFihu1kucq. It is private until it's shared from the page's Share menu.

## Run it locally

```powershell
node prototype/serve.mjs
```

Then open http://localhost:8765. The server also serves `prototype/images/`. It reads the file fresh on each request, so after editing you only need to reload. Set `PORT` to use a different port.

In Claude Code you can also start it with the launch config: `preview_start` with name `prototype` (see `.claude/launch.json`).

Opening `sewing-stash.html` directly from disk is **not** recommended. The file has no `<!doctype>`/`<html>`/`<body>` of its own, because Claude Artifacts add those when it's published, so on its own it renders in quirks mode. `serve.mjs` adds that wrapper for you.

## Edit and republish

In Claude Code, `/prototype check` runs steps 2–3 and `/prototype publish` runs all of them (see `.claude/skills/prototype/SKILL.md`).

1. Edit `sewing-stash.html`. Keep it as a single file with no doctype, html, head or body tags, and keep the `<title>` at the top.
2. Check the script still parses:
   ```powershell
   node -e "const s=require('fs').readFileSync('prototype/sewing-stash.html','utf8');new Function(s.split('<script>')[1].split('</script>')[0]);console.log('OK')"
   ```
3. Check it in the browser at phone width (375px), in both light and dark mode.
4. Republish to the **same** link. In a later Claude conversation, publish with the Artifact tool and pass `url: https://claude.ai/artifact/Jmx6rfNaHqQBHFihu1kucq`. Read the artifact first, then publish `prototype/sewing-stash.html`. Publishing without the URL creates a new link, and Mom's link would stay on the old version.
   - The images are already published with the artifact and stay there between publishes. Pass `files` only when adding or changing a photo, for example `{"images/quilt-triangles.jpg": "prototype/images/quilt-triangles.jpg"}`. The published path must match what the page references.

## How the code is laid out (all inside `sewing-stash.html`)

| Part | What it is |
|---|---|
| `<style>` top | `:root` colour/font tokens, then the dark palette twice (`prefers-color-scheme` and `[data-theme="dark"]`). Every colour comes from a token. |
| `.patchbg` | Fixed patchwork-quilt background ("Trip Around the World" rings of fabric squares), built by `drawQuilt()` and faded by `--quilt-fade`. `applyBg()` switches between quilt, stitching and plain. |
| `.quiltbg` | Fixed quilted-stitch background layer, drawn with SVG masks coloured by `--stitch` / `--stitch-2`. |
| helpers | `parseQty` / `fmtNum` (fractions ↔ numbers, nearest ⅛), dates, icons (`I`), `swatchCss` + `patchwork` (generated fabric pictures). |
| `COMP`, `TYPES` | Project components and per-type templates (required / optional), as in PLAN.md. |
| `seed()` | Sample categories, fabrics and projects. **Bump `v` in `seed()` and `load()`** if the data shape changes, so old saved data is discarded. |
| derived | `spokenFor`, `fabricProjects`, `assigned`, `missing`, `progress`. |
| pages | `pageLanding`, `pageAuth`, `pageCheckEmail`, `pageStash` + `updateStashList`, `pageFabric`, `pageProjects` + `updateProjList`, `pageNewProject`, `pageProject`, `pageShopping`. |
| sheets | `openSheet` / `confirmSheet` (in-page dialogs, since `confirm()` doesn't work in Artifacts), `pickerSheet` (fabric picker). |
| `finishProject` | Finish logic: deducts fabric, removes used-up fabric, moves other projects' items back to Still needed, and writes a report. |
| actions | Event delegation: `data-act` → `A`, `data-input` → `INPUT`, `data-change` → `CHANGE`, `data-submit` → `SUBMIT`. `data-field` binds inputs to `ui.form`. |
| theme | `applyTheme` / `themeBtn` / `themeChoice`. Stores Automatic / Light / Dark under `sewing-stash-theme`. |
| router | Hash routes: `landing`, `signin`, `signup`, `check-email`, `forgot`, `stash`, `fabric-new`, `fabric-<id>`, `projects`, `project-new`, `project-<id>`, `shopping`. |

## Changes made from feedback so far

- Light/dark mode (header toggle, plus Menu → Appearance).
- Sort the stash by Kind.
- New project: type dropdown, and a checklist of every component for the type with amounts.
- Quilted-stitch background.
- Generated patchwork-quilt background.
- **Quilt photos** background (the default): a photo of one of Mom's quilts behind each main page, shown at **full strength with no fading** (Mom's preference). With a photo showing, `body.has-photo` puts loose text (page headings, section headings, back links, hints) on solid panels or pills so it stays readable. **Menu → Appearance → Background** switches between Quilt photos / Patchwork / Stitching / Plain so they can be compared. An explicit choice is stored under `sewing-stash-background`. **Decided 2026-11-30:** the real app uses the quilt photos only, with no Background setting; the switcher stays in the prototype for reference.
  Only two photos are used. The strip-block and white flower quilts were dropped and removed from the published artifact. Their files are still in `images/` but nothing uses them.
  - Welcome, sign in, sign up, check your email, Projects and project pages → `images/quilt-flowers-navy.jpg`
  - Stash, the fabric form and Shopping → `images/quilt-triangles.jpg`
  
  The mapping is `PAGE_PHOTOS` / `photoFor()`.
- Renamed to Quilt My Stash.
- **Less "AI-made" look:**
  - Young Serif headings and a warm muslin / spruce-green / rust palette, with warm browns in dark mode.
  - 6px corners and flat borders, with no soft shadows or glowing pill buttons.
  - Sentence-case labels instead of small ALL-CAPS.
  - "Add fabric" moved from a floating button into the Stash heading.
  - Plain joined toggle buttons, and a rust rule on the current tab.
  - A shorter, plainer Welcome page.
  - Dashed "sewn label" stitching on page headings over photos.
  - Em dashes taken out of the wording.
- **Eye-catching Welcome hero** (`bunting()`, `.hero-card`, `.hero-title`):
  - bunting of fabric flags that sways
  - a big title with a running stitch that sews itself in underneath
  - bigger buttons
  - small dashed tags
  - The motion stops with reduced motion.
- **Welcome page "A look inside" cards** (`peekCard`, `peekStash`, `peekProject`, `peekShopping`, `peekNotes`, `peekReveal`).
  - All four use one shared layout and are the same size: a stitched outline, a 170px picture area, a heading and three lines of text. Mixed card shapes and sizes felt off.
  - The pictures differ:
    - a fabric fan (tap a swatch)
    - patchwork with a progress bar that fills in
    - a notepad list you can tick
    - a quilt photo
  - The cards fade up on scroll.
- **"Check your email" after email sign-up** (`pageCheckEmail`, `A.resendConfirm`, `A.fakeConfirm`), from the security review: email + password accounts must confirm their email before they can sign in. "Create account" with the email form now goes to `#check-email`, which shows the address, a spam-folder reminder, "Send it again" (shows "Sent" and waits 60 seconds before it can be pressed again), "Back to sign in", and a prototype-only "Pretend I tapped the link" that signs in and goes to the stash. "Continue with Google" and the sign-in form still sign in straight away.
- **Design critique changes (2026-11-25, from an Impeccable critique; Mom approved them on 2026-11-30):**
  - **Finish confirm** (`A.askFinish`): an amber "Still needed" box for uncovered items, a note when fabric is short, and "This can't be undone". The confirm button is rust (`confirmSheet(..., 'thread')`).
  - **Finished celebration** (`finishedSheet`, `.done-hero`): the project's patchwork squares are laid down from the top-left corner (`--i` stagger), the rust binding is stitched round the edge (an SVG mask path animated with `stroke-dashoffset`), and a "Finished" label with the date is sewn on. With a main photo, the photo develops in instead. Static with reduced motion. Report lines now share one sentence shape.
  - **"Short" replaces "over-committed"** (`shortBy`): amber "Your stash is short by …" on Already have, "short by …" in the picker, a "Short" filter, and a "Your stash is short" group on the shopping list. Still need is unchanged.
  - **Phone layout:** search and Filters on one row (`.filterbar.tight`); sort is inside "Sort and filter" on phones; Projects filters moved to `projFilterSheet` with removable chips; project card placeholders are a 104px patchwork strip.
  - **Filters sheet:** Sort, Kind, Category, then `<details class="more">` "More filters". "How much" is one Any / Has some free / Short choice (`ui.stash.amount`).
  - **Desktop table:** 8 columns (kind under name, maker under collection; date added only in sort), chips wrap, fits at 930px.
  - **Shopping list:** "Goes with" swatches and size hints per item; ticks saved in `S.shopDone`; "Add it to my stash" (`A.shopAdd`) opens Add fabric pre-filled with `ui.form.assignTo`, and saving sets the fabric aside for that item. Totals removed.
  - **Forms:** errors under their field with `aria-invalid` / `aria-describedby` and focus moved there (`errMsg`, `errAttr`, `focusErr`); Collection · Maker in the same order for precut and yardage; quick buttons in one 5-up row.
  - **Smaller fixes:** 44px chips and project links; `::placeholder` uses `--muted` (dark-mode contrast); still-needed / have boxes use a full border and a square marker instead of a coloured left bar; "Free: None" instead of "0 yd"; fat quarters counted as "12 fat quarters"; toast moved to the top; "Forgot your password?" page (`#forgot`); signing in from a deep link renders that page (`goAfterSignIn`); Menu → "Download my stash" (toast only); Welcome "Plan your quilts" card uses an active project.
