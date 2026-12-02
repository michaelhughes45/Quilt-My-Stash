# Quilt My Stash — Plan
The app is called **Quilt My Stash**.

## Context
Mom tracks her fabric stash and quilt projects in two Google Sheets ("Precuts in my stash", "Quilt my stash"). We're replacing them with a mobile-friendly website she can install to her phone's home screen (PWA). It has two linked parts:
1. **Stash** – every fabric she owns, either a precut (count of packs) or yardage (fractional yards). It tracks how much is spoken for by projects, which can be more than she owns.
2. **Projects** – each project has a type (quilt, runner, pillow, bag, …) and a list of fabric components (backing, binding, batting, …). For each component it shows how much is needed vs. what's assigned from the stash.

Choices made: React + Vite (TanStack Query for server data), Neon Postgres, data entered by hand (no import), hosted on Vercel.

## How it's built (project context)
This file is the product plan: what each screen does and what Mom has decided. The build is driven by the files below, set up the same way as the devstash and task-master projects:
- **`context/project-overview.md`**: technical overview (stack, architecture, full SQL data model, project structure, env vars, roadmap).
- **`context/coding-standards.md`**: rules for the React SPA, the `api/` functions, plain SQL on Neon, fractions, dates, styling and writing for Mom.
- **`context/ai-interaction.md`**: the workflow for every feature (spec → branch → build → test → commit → merge).
- **`context/current-feature.md`**: the feature in progress, plus the history of finished ones.
- **`context/features/NN-*-spec.md`**: one spec per step of the [Implementation order](#implementation-order), each sized for one session.
- **`.claude/skills/`**: `/feature load|start|review|test|explain|complete`, `/prototype run|check|publish`, `/research`, `/cleanup`, `/list-components`.
- **`.claude/agents/`**: `code-scanner`, `ui-reviewer` (Mom's readability, 375px, light/dark, match with the prototype), `auth-auditor` (Better Auth, session checks and data ownership in every `/api` function, Blob uploads), `stash-math-reviewer` (fractions, spoken-for, Finish deduction, automatic dates).
- **`.mcp.json`**: Neon, Context7 and Playwright MCP servers.

## Clickable prototype (front end only)
Before building the real app we made a clickable prototype to get Mom's input on the design. It has no backend, uses sample data and saves changes only in the viewer's browser.
- **Source:** `prototype/sewing-stash.html`. It is a single file with inline CSS and JS and no build step. See `prototype/README.md` for how to run, edit and republish it.
- **Shared link (private until shared from the page's Share menu):** https://claude.ai/artifact/Jmx6rfNaHqQBHFihu1kucq
- **Run locally:** `node prototype/serve.mjs`, then open http://localhost:8765.
- It covers every screen below. **The prototype is the reference for look and behaviour.** When the real app is built, match it unless Mom's feedback says otherwise.

Decisions the prototype has settled (already reflected in the sections below):
- The stash can be sorted by **Kind**.
- The **New project** form picks the type from a **dropdown** and lists **every** component for that type as a checklist, with amounts.
- There is a **light and dark mode**.
- The background is **Mom's quilt photos** (decided 2026-11-30; no background setting).
- Fabrics use **generated swatches**, not photos (decided 2026-11-30).
- The app's name is **Quilt My Stash**.
- Email sign-up is followed by a **"Check your email"** page (added after the security review; Mom approved it on 2026-11-30).
- **Design critique changes (2026-11-25, from an Impeccable critique; Mom approved them on 2026-11-30):**
  - **Finish is safer:** the confirm lists anything still needed, says which fabric is short, and says it can't be undone. Its button is rust like the Finish button.
  - **Finishing is celebrated:** the result screen shows the quilt being pieced together, the binding stitched round the edge and a "Finished" label sewn on, then what changed in the stash.
  - **"Short", not "over-committed":** fabric spoken for more than she has is called short ("Your stash is short by ¼ yd") and shown in amber on the project page and the shopping list.
  - **Less in the way on phones:** search and Filters share one row; sort moved into the Filters sheet on phones; the Projects status, type and "still needs fabric" filters moved into a Filters sheet; project card placeholders are a short patchwork strip.
  - **Shopping list you can shop from:** each project shows "Goes with" swatches and the finished size; ticks are kept on the phone; a ticked item offers "Add it to my stash", which adds the fabric and sets it aside for that item. The cross-project totals were dropped.
  - Form errors sit under their field; tap targets are at least 44px; one Collection · Maker order for both kinds of fabric; "Forgot your password?" page; signing in from a stash link goes to the stash.

## Look and feel (from the prototype)
- **Homemade, not "AI template" (decided):** it should feel like a craft notebook, not a generic app. So:
  - a warm serif for headings
  - small corner rounding (6px) and flat 1px borders, no soft drop shadows or glows
  - labels in sentence case, never small ALL-CAPS
  - no floating action button; "Add fabric" and "New project" are ordinary buttons in the page heading
  - joined plain buttons instead of pill toggles; a coloured rule marks the current tab
  - plain wording without em dashes
  - a short, plain Welcome page instead of the hero + feature cards + numbered steps pattern
  - page headings over a quilt photo look like a sewn-on label, with a dashed stitch line just inside the edge
- **Readable for Mom:** body text 17px in **Atkinson Hyperlegible** (designed for low-vision readability). Headings use **Young Serif** (both from Google Fonts). Tap targets are at least 44–48px.
- **Colours:** defined as CSS tokens. Unbleached-muslin background (`#F5F0E6`), spruce-green actions (`#2F5D50` light / `#8FC4AF` dark), rust-thread highlights (`#A94E27` / `#E59C72`) for Finish, type labels and the current tab, and green / amber / red for have / still need / short. Colour is never the only signal: still-needed and have boxes have a full coloured border or tint plus a small square marker and words, never a coloured bar down one side. Dark mode uses warm browns rather than blue-greys.
- **Motion:** two authored moments only. The Welcome hero (bunting and stitch) and the **Finished** celebration (squares laid down from the corner, binding stitched on, label sewn on, about 3 seconds). Everything else is still. Both stop with reduced motion.
- **Light and dark mode:** both palettes are defined as tokens. The default, **Automatic**, follows the phone setting. A moon/sun button in the header flips between light and dark, and **Menu → Appearance** offers Automatic / Light / Dark. The choice is remembered on the device (localStorage) and applied by setting `data-theme` on `<html>`.
- **Background: Mom's quilt photos (decided 2026-11-30):** a photo of one of Mom's own quilts behind every page, at **full strength. Don't fade or dim the photos** (decided: fading didn't look good). There is no background setting: the prototype's Patchwork, Stitching and Plain alternatives were only for comparing and are not built. For readability, anything that would sit directly on the photo gets a solid panel or pill: page headers, section headings, back links and hint text. Cards and forms are already solid. **Only two photos are used** (decided: the strip-block and white flower quilts were dropped). They alternate along the bottom tabs so neighbouring pages look different:
  - navy flower quilt on Welcome, sign-in and the other account pages, Projects and project pages
  - half-square-triangle quilt on Stash, the fabric form and Shopping

  In the real app these are static assets in `public/images/` (later, perhaps her own uploaded project photos).
- **Fabric pictures:** fabrics have no photo field. Each one gets a generated swatch pattern (dots, stripes, gingham, plaid, floral…), and a project with no photo shows a **patchwork** of the swatches of the fabric assigned to it. *(Decided 2026-11-30: generated swatches, no fabric photos.)*
- **Navigation:** a bottom nav on phones becomes top tabs at ≥900px. The Stash list becomes a sortable table at ≥900px. Dialogs are bottom sheets on phones and centred panels on wide screens. Confirmations are always in-page (no browser `confirm()`).

## Why Neon (and not MongoDB or Firebase)
Neon works well here. The data is relational: fabrics ↔ allocations ↔ project components. Postgres can compute "spoken for" and "still need" with simple SUM queries. A static site can't safely hold DB credentials, so we add a few **Vercel serverless functions** (`/api/*`) that talk to Neon via `@neondatabase/serverless`. MongoDB would work the same way, but Atlas's browser-facing Data API is deprecated, so there's no advantage to it. Vercel's free tier gives HTTPS, which installing to the home screen requires.

**Images:** stored in **Vercel Blob** (free tier, same platform). The browser shrinks each photo before upload (max ~1600px, JPEG ~0.8, so phone photos land around 300 KB). `/api/upload` returns a signed client-upload token, the file goes straight to Blob, and the DB stores only the URL.

**Auth:** use **Better Auth** (open-source TypeScript auth library), mounted in a Vercel function at `/api/auth/*` and storing its user, session and account tables in the same Neon database. It provides:
- **Sign in with Google** (OAuth client from Google Cloud Console; env vars `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`)
- **Email + password** sign-up and sign-in, with passwords hashed by the library
- **Password reset**: "Forgot your password?" emails her a link (good for 1 hour) to choose a new one. Emails are sent with **Resend** (free tier). The reply is the same whether or not the email has an account, and a new password signs out her other devices. To reach Mom's inbox, Resend needs a verified sending domain before launch.
- **Email verification** (decided in the security review): a new email + password account gets a "Confirm your email" link (also sent with Resend) and can't sign in until it's used. This stops someone signing up with Mom's address before she does, and Better Auth will only link Google to a password account whose email is confirmed. Google sign-ups are already confirmed by Google.
- HTTP-only session cookies that last a long time, so she stays signed in on the home-screen app
- Linking Google to an existing account that has the same, confirmed email address

Every data table gets a `user_id`, and every API query is scoped to the signed-in user. Mom's data is private, and if a friend or relative signs up, they get their own separate stash. Every `/api` function except `/api/auth/*` rejects requests without a valid session (401), and every write also checks that it came from the app's own address.

**Sign-up is open:** anyone can create an account and get their own private stash. An optional `ALLOWED_EMAILS` env var can still lock it down later (only those emails can create accounts); it is left empty in production.

**Limits per account:** because anyone can sign up, each account has generous caps so one account can't use up the free tiers: 5,000 fabrics, 500 projects, 100 categories, 50 items and 200 notes per project, 30 photos per project and 500 photos per account. Hitting one gives a plain message ("You've reached the limit of 30 photos for this project. Delete one to add another."). Mom will never get near them.

**Backups:** her stash is the whole point, so the Neon `production` branch gets a daily snapshot schedule, and Menu → "Download my stash" saves a spreadsheet (CSV) copy of her fabric and projects she can keep. How to restore is written down in `context/project-overview.md` (Deploying).

**Photos are private by link only:** Blob photo URLs are long and random but not behind sign-in (unless the installed `@vercel/blob` supports private stores, which spec 19 checks). Every photo is re-drawn in the browser before upload, which also removes the phone's location data.

## Project layout (new repo at `D:\programming\Projects\Sewing App`)
The full tree is in `context/project-overview.md` (Project Structure).
```
package.json, vite.config.ts (vite-plugin-pwa), vercel.json (SPA rewrite, headers)
db/migrations/NNN-name.sql    – tables + views, applied in order by scripts/migrate.ts (npm run db:migrate)
db/seed.ts                    – demo user + the prototype's sample data (development branch only)
api/_lib/db.ts                – Neon client (sql tagged template + Pool for transactions)
api/_lib/env.ts               – Zod-validated server env vars
api/_lib/http.ts              – JSON responses, method switch, input parsing, error → status
api/_lib/email.ts             – Resend: password reset email
api/_lib/auth.ts              – Better Auth config (Google + email/password, shared Neon Pool) + requireUser()
api/auth/[...all].ts          – Better Auth handler
api/fabrics.ts                – GET list (with spoken_for, projects), POST, PUT, DELETE
api/projects.ts               – GET list/detail, POST, PUT, DELETE, POST ?action=finish
api/components.ts             – CRUD project components
api/allocations.ts            – CRUD fabric→component assignments
api/categories.ts             – list/create/rename/delete categories
api/notes.ts                  – CRUD project notes
api/images.ts                 – list/caption/delete project images (deletes the Blob too), set main
api/upload.ts                 – Vercel Blob client-upload token (auth-checked)
src/lib/imageResize.ts        – canvas downscale + JPEG before upload
src/lib/filters.ts            – pure filter/sort functions for fabrics & projects (unit-tested)
src/components/FilterBar.tsx, CategoryInput.tsx, PhotoGrid.tsx, NotesList.tsx
src/lib/fractions.ts          – parse "1 1/2", "3/4", "1.5" → number; format to nearest 1/8
src/lib/projectTypes.ts       – component templates per type (below)
src/lib/api.ts                – fetch wrapper
src/pages/Landing.tsx, SignIn.tsx, SignUp.tsx, ForgotPassword.tsx, ResetPassword.tsx
src/pages/Stash.tsx, FabricForm.tsx, Projects.tsx, ProjectDetail.tsx, ShoppingList.tsx
src/lib/authClient.ts         – Better Auth React client (useSession, signIn.social, signIn.email)
src/components/RequireAuth.tsx – route guard → redirect to /signin
src/components/QtyInput.tsx, FabricPicker.tsx, BottomNav.tsx, ThemeToggle.tsx
src/lib/theme.ts              – Automatic / Light / Dark preference (localStorage) → data-theme on <html>
src/styles/tokens.css         – colour + font tokens for both themes, photo background helpers (port from the prototype)
src/lib/swatches.ts           – generated fabric swatch patterns + project patchwork placeholder
prototype/                    – clickable front-end-only prototype (see "Clickable prototype")
public/images/, public/icons/ – the two quilt photos, PWA icons
context/, .claude/, AGENTS.md – project context, feature specs, skills and agents (see "How it's built")
```

## Data model (`db/migrations/`)
The exact SQL is in `context/project-overview.md` (Data Model).
- **Better Auth tables**: user, session, account and verification, generated by the Better Auth CLI.
- **user_id**: `fabrics`, `categories` and `projects` each carry `user_id` (FK to user). Child tables (components, allocations, notes, images, fabric_categories) are scoped through their parent. Category names are unique per user.
- **fabrics**: id, kind (`precut` | `yardage`), precut_type (Jelly Roll, Charm Pack, Layer Cake, Fat Quarter, Fat Eighth, Fat Quarter Petite, Jolly Bar, Honey Bun, or a custom value), name/description (used mainly for yardage, e.g. "navy flannel"), fabric_type (optional: cotton, flannel, minky…), qty numeric, collection (opt), maker (opt), notes (opt), **date_added** (date; defaults to today, editable), timestamps.
- **categories**: id, name (unique, case-insensitive), for example Children, Christmas, Patriotic. She creates them herself; typing a new name in the fabric form creates it on the spot.
- **fabric_categories**: fabric_id, category_id. A fabric can have several categories, such as Christmas and Children.
- **projects**: id, name, type, status (`planned` | `in_progress` | `finished`), finished_size (text, required), block_size (opt), **date_started**, **date_finished** (both nullable dates), **main_image_id** (nullable, points to project_images), timestamps.
- **project_notes**: id, project_id, body text, created_at, updated_at. A list of separate notes, each editable and deletable, newest first.
- **project_images**: id, project_id, url (Blob), caption (opt), is_completed_photo bool, created_at.
- **project_components**: id, project_id, component (precut/yardage, background, backing, border, binding, interfacing, batting, zipper, other), label (for "other"), required bool, unit (`yards` | `precuts` | `each`), qty_needed numeric.
- **allocations**: id, component_id, fabric_id (nullable, `ON DELETE SET NULL`), qty numeric, qty_deducted numeric (filled in on finish), fabric_snapshot text (filled in on finish). When an allocation is added or edited, the fabric's "spoken for" updates automatically.
- **View `fabric_summary`**: each fabric plus `spoken_for = SUM(allocations.qty)` over non-finished projects (skipping fabric Finish already deducted, so re-opening a project doesn't count it again), plus an array of project names. This gives the "Spoken for" column and the multi-project "Projects" column without storing duplicate data.

**Indexes:** Postgres doesn't index foreign keys by itself, so every `user_id`, `project_id`, `component_id`, `fabric_id` and `category_id` column gets an index in the migration that creates it (see `context/project-overview.md`).

`qty` stays a number; units come from `kind` (precut = count, yardage = yards). Spoken-for may exceed qty, and the UI marks that row as short rather than blocking it.

## Project type templates (`src/lib/projectTypes.ts`, from "Quilt my stash")
| Field / component | quilt | runner | pillow | bag |
|---|---|---|---|---|
| finished size | req | req | req | req |
| block size | opt | opt | opt | – |
| precut/yardage | req | req | req | req |
| background | opt | opt | opt | opt |
| backing | req | req | req | req |
| border | opt | opt | opt | – |
| binding | opt | opt | opt | opt |
| interfacing | opt | opt | opt | opt |
| batting | req | req | req | req |
| zipper | – | – | – | opt |
| other | – | – | – | opt (repeatable) |

**New project form:** the type is picked from a dropdown. Picking it lists every component for that type as a checklist. Required ones are ticked and locked, and optional ones start unticked. Each ticked item has an amount field (fractions OK) and a unit. For types that allow "other", "+ Add another item" adds a named row. Amounts can be left blank and filled in later. Components can still be added or removed afterwards with "Edit items". Each type is a plain config object, so new types (e.g. "table topper") are a one-line addition. An "Other" type has everything optional.

## Automatic dates
- When a fabric is created, **date_added** is set to today.
- When a project's status changes to **In progress** (a "Start project" button, or the status dropdown), **date_started** is set to today if it's empty.
- When a project is **finished**, **date_finished** is set to today.
- Moving a project back to an earlier status clears the later date.
- Every date can still be edited by hand, for example to backfill older projects.

## Search, filter & sort
Filtering and sorting run in the browser. Her stash is a few hundred rows at most, so the API returns everything once and the UI filters instantly. The filter state is kept in the URL query string, so the back button and saved shortcuts work. A shared `FilterBar` component provides a search box, a "Filters" sheet, a sort dropdown, and a row of removable chips for the active filters.

**Fabrics**
- Text search across name, precut type, collection, maker, categories and notes.
- Filters:
  - Kind: precut / yardage
  - Precut type
  - Category (multi-select)
  - Maker
  - Qty ≥ / ≤ a number (fractions accepted)
  - How much: Any / Has some free (qty − spoken for > 0) / Short (spoken for > qty)
  - Used in project / not used
  - Date added from–to
- Sort by:
  - Name
  - Kind (precuts grouped by precut type, then yardage by fabric type)
  - Collection
  - Maker
  - Qty
  - Spoken for
  - Available
  - Date added
  - Ascending or descending for each
- **Layout:** on phones, a list of cards, with search and a "Filters" button on one row. The sheet is "Sort and filter": sort, Kind and Category first, then the rest under "More filters". From 620px the sort dropdown also sits in the bar. On wider screens, a real table whose column headers can be tapped to sort, matching the spreadsheet she's used to. It has eight columns (kind under the fabric name, maker under the collection) so it fits a laptop; kind and date added stay in the sort menu.

**Projects**
- Text search across name, type, notes text and the names of fabrics used.
- Filters: status (Planned / In progress / Finished), type, started from–to, finished from–to, has fabric shortfall.
- Sort by name, date started, date finished, last updated or type.
- **Toggle:** a segmented control at the top of the Projects page switches between **Ongoing** (planned + in progress) and **Finished**. Both views use cards.
- Below it, search and a "Filters" button share one row. Status, "Still needs fabric", type and sort are in the Filters sheet, with removable chips for the active ones, so the first card shows without scrolling on a phone.

## Landing & sign-in (public pages)
- **`/` Landing page**: shown to visitors who aren't signed in. Signed-in users go straight to `/stash`. It has:
  - **An eye-catching hero** (decided: the Welcome page is the first thing new people see and is rarely seen after sign-in, so it's the one place the app shows off). It's a big card over the navy quilt photo with:
    - **bunting** across the top: a string of triangle flags cut from the stash swatches, sagging in a curve and swaying gently
    - a very large serif **"Quilt My Stash"** title with a rust **running stitch that sews itself in** underneath
    - one plain sentence ("Your fabric, the quilts you're working on, and a list of what to pick up next time you're at the shop.")
    - big **Sign in** / **Create account** buttons, side by side even on a phone
    - three dashed-outline tags: "Precuts & yardage", "Fractions like 1 ¾ yd", "Works on your phone"
    
    The bunting and the stitch stop moving when the phone is set to reduce motion.
  - **"A look inside"**: four cards built from real (sample) data. There are no numbered "How it works" steps.
    - **All four share one layout and are the same size** (decided: mixed card shapes and sizes felt off). Each has a stitched outline, a picture area of the same height, a heading that fits on one line, and up to three lines of text.
    - The variety is inside the picture area:
      - *Every fabric you own*: a fan of fabric swatches. Tapping one lifts it and shows how much she has and how much is free.
      - *Plan your quilts*: a patchwork picture with a progress bar that fills in.
      - *Take the list to the shop*: a ruled notepad with items that can be ticked off for show; nothing is saved.
      - *Photos and notes*: one of her quilt photos, with a note in the text.
    
    The cards fade up as they scroll in (not with reduced motion). They are one column on phones and two at ≥760px.
  - an "Install on your phone" tip that works on **both Android and iPhone** and shows the steps for the phone it's opened on (both on a computer):
    - **Android** (Mom's phone): an **Install app** button that opens Chrome's own install prompt, or menu (⋮) → Install app.
    - **iPhone**: Share → Add to Home Screen (iPhone has no install button, so the steps are shown with the Share icon).
- **`/signin` and `/signup`**: a big "Continue with Google" button, an "or" divider, an email + password form, and a link between the two pages. Sign in also has a "Forgot your password?" link.
- **After email sign-up**: a "Check your email" page ("We've sent a link to confirm your email. Tap it to finish signing up.") with a reminder to check the spam folder and a "Send it again" button. Tapping the link signs her in and goes to `/stash`. Signing in before confirming shows the same page. "Send it again" shows "Sent" and waits 60 seconds before it can be pressed again. *(In the prototype at `#check-email`; Mom approved it on 2026-11-30.)*
- **`/forgot-password`**: one email field and "Send me a link". It always answers "If that email has an account, we've sent a link…", with a reminder to check the spam folder.
- **`/reset-password`**: opened from the email link. New password and confirm, with a show/hide button. Afterwards she goes to sign in with a "Your password is changed" note. An old or used link says it has expired and offers a new one.
- The installed home-screen app opens at `/stash`. Without a session it redirects to `/signin`, not to the landing page. With no signal it opens on the saved copy instead of the sign-in page.

## Screens (mobile-first, bottom nav: Stash · Projects · Shopping; the header has a light/dark toggle and a menu with Appearance and Sign out)
- **Stash**: the `FilterBar` above a list of cards (a table on desktop). Each card shows type/name, collection · maker, category chips, **Qty**, **Spoken for**, and project chips. Tap a card to edit; the **Add fabric** button in the page heading adds one. Collection, maker, category and project are all optional.
- **Fabric form**: choose Precut or Yardage. A precut gets a type dropdown and a whole-number count. Yardage gets a `QtyInput` that accepts fractions and has quick buttons (¼ ½ ¾ 1). The form also has a category chip input (autocomplete from existing categories or type a new one), date added, and a list of the projects this fabric is used in. Collection and Maker are a pair in the same order for both kinds. A problem shows under its field in red, the field gets a red border, and the cursor moves to it.
- **Projects page (`/projects`)**:
  - an **Ongoing | Finished** toggle (remembered in the URL), the `FilterBar`, and a "+ New project" button
  - projects shown as **cards** in a responsive grid: one column on phones, two or three on wider screens
  - **each card**: main photo across the top (a short patchwork strip of its fabrics if none), name, type badge, status pill, and dates ("Started Mar 3" or "Finished Nov 12")
  - **Ongoing cards** also show a progress bar ("4 of 6 items have fabric") and a "Still need: backing, binding" line. **Finished cards** show the finished photo and how long it took.
  - tapping a card opens that project's page
  - when a view is empty, a friendly message with a "Create your first project" button.
- **Project page**: each project has its own page at `/projects/:id`, which can be linked or bookmarked. Top to bottom:
  1. **Project info**:
     - the main photo, large (tap to change), or a placeholder
     - name, type and status, with Start/Finish buttons
     - date started and date finished
     - finished size and block size
     - a summary such as "Needs: 2 ¼ yd backing, binding · Have: 4 of 6 items"
     - Edit opens the info form.
  2. **Still needed**: every component that isn't fully covered, with the amount missing (e.g. "Backing – need 1 ½ yd more"). An Edit/"+ Add item" mode lets her:
     - add, remove and change components and their needed quantities
     - **assign fabric from the stash** with `FabricPicker`: a searchable dropdown of her fabric table (shows name, collection, available qty), then a qty field (fractions OK). One component can be covered by several fabrics.
  3. **Already have**: the components covered by assigned stash fabric. Each lists the fabric(s) and the qty assigned. She can edit the qty or unassign it, which moves the item back to Still needed. A component that is only partly covered appears in both lists: the covered amount here, the remainder in Still needed. If a fabric is short (spoken for more than she has), its item turns amber with "Your stash is short by ¼ yd. You have ¾ yd, and 1 yd is set aside across your projects."
  4. **Photos** and 5. **Notes** (below).
- **Photos**: a grid with an "Add photo" button (phone camera or gallery via `<input type="file" accept="image/*">`). Tapping a photo opens a full-screen view with an optional caption, "Set as main photo", and Delete.
- **Notes**: a list of separate notes, each showing its date. "+ Add note" adds one; tapping a note edits it in place; each note can be deleted.
- **Finish project**: a rust button. Its confirm shows:
  - an amber "Still needed: ½ yd binding" box if anything isn't covered (finishing is still allowed)
  - each deduction ("2 yd of Navy flannel → 1 yd left")
  - which fabric is short, so only what she has comes out
  - "This can't be undone. If you move it back to in progress later, the fabric won't come back to your stash."
  
  After the confirm it does all of the following automatically:
  - marks the project finished and sets date finished
  - deducts the fabric from the stash (see below)
  - opens the **Finished** screen: the main photo (or the project's patchwork) with the celebration animation, "Sunrise Lap Quilt is done!", "Took about 2 months · 60" x 72"", what changed in the stash, and "Add a photo of the finished quilt?", which makes that photo the main photo, replacing the planning photo (the old one stays in the gallery)

## Spoken-for vs. stash deduction
- **While a project is planned or in progress**, assigning fabric only adds to that fabric's **Spoken for**. The stash qty doesn't change.
- **On Finish**, `POST /api/projects?action=finish` runs as one database transaction:
  1. For each allocation, subtract `min(allocated, fabric.qty)` from the fabric. If more was assigned than she has, only what's actually there is removed and qty never goes below 0.
  2. Save a snapshot of the fabric's description (name, precut type, collection) on the allocation. That way the finished project still shows what it used after the fabric is gone.
  3. **Delete any fabric whose qty reaches 0** from the stash. `allocations.fabric_id` uses `ON DELETE SET NULL`, so the finished project's history is kept.
  4. If a deleted fabric was also assigned to *other* active projects, those allocations are removed and the items move back to their **Still needed** lists.
- **Afterwards**, the Finish result screen summarises what happened, one sentence shape per line: "Used 1 ½ yd of Navy flannel. 1 ½ yd left." · "Used 2 packs of Charm Pack – Laguna Sunrise. All used up, so it's off your stash." · "Stars & Stripes was also set aside for Table Runner (binding). That item is back on Still needed."
- Moving a finished project back to in progress does **not** restore fabric. The confirm dialog says so.
- **Shopping list**: every component across active projects that still needs fabric, grouped by project. Each project shows its finished size and "Goes with" swatches of the fabric already set aside, so she can match in the shop; backing, binding and batting say what size they're for. A "Your stash is short" group lists fabric spoken for more than she has. Ticks are saved on the phone. A ticked item offers "Add it to my stash", which opens Add fabric filled in and sets the new fabric aside for that item. There are no cross-project totals (two backings are usually two different fabrics). It still opens with no signal in the shop: the app keeps the last good copy of her stash and projects on the phone and shows "You're offline. Showing your list from 10:42" (read-only; ticks still work).

## Implementation order
Each step is one or more specs in `context/features/`, built in order with `/feature load <spec>` and ticked off in the Roadmap in `context/project-overview.md`. Polish (large tap targets, readable fonts, light/dark mode, the quilt photo backgrounds, matching the prototype) is part of every UI spec rather than a step at the end.
1. **Setup**: `01-project-setup` ✅ (Vite + React + TS, router, tokens, fonts, theme, Vitest, Vercel config), `02-fractions-lib` ✅ (`fractions.ts` with unit tests), `03-database-setup` ✅ (Neon branches, driver, migrations runner, env).
2. **Sign-in**: `04-auth-email-password` ✅ (Better Auth, `requireUser()`, sign-in/up pages, route guard), `05-auth-google-allowlist` ✅ (Google, account linking, `ALLOWED_EMAILS`), `06-auth-password-reset` ✅ (Resend, email verification, forgot / reset pages).
3. **Shell and Welcome**: `07-app-shell` ✅ (header, nav, menu, Appearance, backgrounds, sheets), `08-landing-page` ✅ (bunting hero, "A look inside" cards, install tip).
4. **Stash**: `09-fabrics-backend` ✅ (fabrics, categories, API, seed), `10-stash-page` ✅ (cards, desktop table, sorting), `11-fabric-form` ✅ (categories, date added), `12-stash-filters` ✅ (`FilterBar`, `filters.ts`).
5. **Projects**: `13-projects-backend` ✅ (components, allocations, `fabric_summary`, automatic dates), `14-projects-page` ✅ (Ongoing/Finished cards, search), `15-new-project-form` ✅ (type checklist with amounts), `16-project-page` ✅ (allocations, Start), `17-finish-project` ✅ (deduction transaction).
6. **Notes and photos**: `18-project-notes` ✅, `19-project-photos` (Vercel Blob upload, main photo, finished-project photo prompt).
7. **Shopping and install**: `20-shopping-list`, `21-pwa` (vite-plugin-pwa manifest, icons, `display: standalone`, offline copy of the stash and projects).
8. **Deploy**: `22-deploy` (Vercel + Neon production, security headers, backups and "Download my stash") and add the site to her phone's home screen.

## Verification
- `npm test`: fraction parsing and formatting (`1 1/2` → 1.5 → "1 ½", etc.), plus `filters.ts`. The filter tests cover a category filter, kind filter, qty ≥ 1 ½, a text search that matches a category, sorting by date added, and the projects' finished-date range.
- Dates: Start a project and check that date started is today. Finish it and check that date finished is set. Move it back to In progress and check that date finished clears. A new fabric gets today's date added.
- Photos: upload a large phone photo and check it's resized to under ~500 KB. Set it as the main photo and check it shows on the project card. Finish the project, add the finished photo, and check it becomes the main photo. Delete a photo and check its Blob is removed.
- Notes: add, edit and delete several notes and check that the order and timestamps are right.
- Finish/deduction test. Set up fabric A (qty 3 yd) assigned 1 ½ to project P1, fabric B (qty 1 Charm Pack) assigned 1 to P1 and 1 to P2, and fabric C (qty 2) assigned 5 to P1, more than she has. Finish P1, then check:
  - A is now 1 ½.
  - B is deleted, and P2's backing moves back to Still needed.
  - C goes to 0 and is deleted, with only 2 deducted.
  - P1 still shows all three fabrics by their snapshot names.
  - Spoken-for totals are correct before and after.
- `vercel dev` locally against a Neon dev branch: create a precut and a yardage fabric, create a quilt (required components appear), and allocate more than the fabric's qty. Check that spoken-for exceeds qty, the "Short by …" note shows, and both project names appear on the fabric when it's used in two projects. Then finish a project and check that stash quantities drop.
- Auth: sign up with email and password, check that signing in is refused until the confirm link is used, confirm, sign out, and sign back in. Sign in with Google using the same email and check it reaches the same account. An unconfirmed password account with the same email as a Google sign-in is never linked to it. Create a second user and confirm they can't see the first user's fabric, both in the UI and by calling `/api/fabrics?id=<other user's id>`, which should return 404. Signed out, `/api/*` returns 401, `/` shows the landing page, and `/stash` redirects to `/signin`. With `ALLOWED_EMAILS` set, an unlisted email is refused.
- Security: a write sent from another site (wrong `Origin`) is refused (403); a non-UUID `?id=` returns 404, not 500; going over an account limit gives the plain message; the response headers include the Content-Security-Policy; a Preview build never runs migrations against `production`; deleting a project removes its photos from Blob.
- Password reset: request a link, set a new password, and sign in with it; the old password fails and other devices are signed out. An unknown email gets the same reply and no email. A used or expired link shows the "expired" message.
- In the browser pane at a phone viewport size: check the landing page and app layout, and that the page can be installed.
- Theme: with Appearance on Automatic, switching the OS between light and dark changes the app. Choose Light or Dark, reload, and check the choice sticks. In both themes, text stays readable over the quilt photos.
- Compare each screen side by side with the prototype (`node prototype/serve.mjs` or `/prototype run`).
- Agent reviews: `stash-math-reviewer` after the projects backend and Finish specs, `auth-auditor` after sign-in and photo uploads, `ui-reviewer` on each screen, and a `code-scanner` pass before deploying.
- Deploy a preview to Vercel and install it on **both** an Android phone (Chrome: Install app button or ⋮ → Install app; Mom's phone) and an iPhone (Safari: Share → Add to Home Screen). On each, confirm it launches standalone and the login persists.
