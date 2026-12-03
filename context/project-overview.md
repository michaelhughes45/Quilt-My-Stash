# 🧵 Quilt My Stash — Project Overview

> A mobile-friendly fabric stash and quilt project tracker for Mom. It replaces her "Precuts in my stash" and "Quilt my stash" Google Sheets: every fabric she owns, how much of it is spoken for, what each project still needs, and a shopping list for the fabric shop.

`PLAN.md` is the product plan: what each screen does and every design decision Mom has made. This file is the technical overview for building it: stack, architecture, data model, structure, environment, workflow and the roadmap of feature specs. When they disagree, `PLAN.md` wins on behaviour and this file wins on implementation; fix whichever is out of date.

---

## 📑 Table of Contents

- [Problem](#-problem)
- [Target User](#-target-user)
- [Core Features](#-core-features)
- [Stash Rules](#-stash-rules)
- [Data Model](#️-data-model)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [UI / UX](#-ui--ux)
- [Project Structure](#-project-structure)
- [Environment Variables](#-environment-variables)
- [Development Workflow](#️-development-workflow)
- [Deploying](#-deploying)
- [Prototype](#-prototype)
- [Roadmap](#-roadmap)
- [Open Questions](#-open-questions)
- [Resources](#-resources)

---

## 📌 Problem

Mom tracks her fabric in two spreadsheets. They don't link: she can't see which projects a fabric is promised to, how much a project still needs, or what to buy, and spreadsheets are awkward on a phone in a fabric shop. Quilt My Stash links fabric to projects, keeps the totals for her, and works from her home screen.

---

## 🧑‍💻 Target User

- **Mom**: an experienced quilter, not a tech person. Mostly on her **Android phone (Chrome)**, sometimes on a computer. The app must work just as well on **iPhone (Safari)** for anyone else who signs up. Needs large, plain text, big tap targets and nothing that feels like a generic app.
- Anyone can sign up and get their own separate stash (every row belongs to a user). `ALLOWED_EMAILS` can lock sign-up down later but is empty in production. No sharing, teams or billing.

---

## ✨ Core Features

Full behaviour is in `PLAN.md` (Screens, Search, filter & sort, Spoken-for vs. stash deduction).

### A) Stash
- Every fabric: **precut** (count of packs, with a precut type) or **yardage** (fractional yards), with optional fabric type, collection, maker, categories, notes and date added.
- Shows **Qty**, **Spoken for** (assigned to unfinished projects, can exceed Qty) and the projects using it.
- Cards on phones, a sortable table at ≥900px. Search, filters and sort in the URL.

### B) Projects
- A type (quilt, runner, pillow, bag, other) with a template of fabric components (backing, binding, batting, …), each with an amount needed.
- Assign stash fabric to components; the page splits **Still needed** and **Already have**.
- Planned → In progress → Finished, with automatic dates.
- **Finish** deducts the fabric from the stash in one transaction and reports what happened.
- Notes and photos (Vercel Blob), with a main photo and a finished-project photo.

### C) Shopping list
- Every component across active projects that still needs fabric.

### D) Welcome and sign-in
- A public Welcome page with the bunting hero and "A look inside" cards.
- Email/password or Google sign-in; long-lived sessions so the home-screen app stays signed in.
- Sign-up is open to anyone. Email/password accounts must confirm their email (link sent with Resend) before they can sign in.
- "Forgot your password?" sends a reset link by email (Resend).
- Generous per-account limits so open sign-up can't exhaust the free tiers (see [Account limits](#-account-limits)).
- Menu → "Download my stash" saves a CSV copy of her fabric and projects (her own backup).

### E) Installable app (PWA)
- Installs to the home screen, opens standalone at `/stash`.
- Works with poor signal in a fabric shop: the last good copy of her stash and projects is kept on the phone, so Stash, Projects and the shopping list still open offline (read-only, with a "Showing your list from …" note).

---

## 🧮 Stash Rules

- `qty` is a number. Unit from `kind`: precut = whole count, yardage = yards. Component units: `yards` | `precuts` | `each`.
- Quantities are typed and shown as fractions ("1 ½", "¾"), rounded to the nearest ⅛, through `src/lib/fractions.ts`.
- **Spoken for** = sum of allocations on non-finished projects that Finish hasn't already deducted (`fabric_summary` view; a re-opened project's used fabric doesn't count again). **Available** = qty − spoken for. Over-committed when spoken for > qty: shown (as "short" in the UI), never blocked.
- **Still need** = max(0, needed − assigned). A partly covered component is in both lists.
- **Finish** (one transaction): subtract `min(allocated, fabric.qty)` per allocation, save `qty_deducted` and a `fabric_snapshot`, delete fabrics that reach 0 (`ON DELETE SET NULL` keeps history), remove the deleted fabrics' allocations from other active projects, set Finished and `date_finished`. Re-opening does not restore fabric.
- **Automatic dates**: new fabric → `date_added` today; In progress → `date_started` today if empty; Finished → `date_finished` today; moving back clears the later date. "Today" comes from the browser.

---

## 🗄️ Data Model

Plain SQL in `db/migrations/`. All ids are `uuid` (`gen_random_uuid()`), timestamps `timestamptz default now()`, quantities `numeric(8,3)`, dates `date`.

```sql
-- Better Auth: "user", session, account, verification (generated by the Better Auth CLI)

create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
create unique index categories_user_name on categories (user_id, lower(name));

create table fabrics (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  kind text not null check (kind in ('precut', 'yardage')),
  precut_type text,            -- Jelly Roll, Charm Pack, ... or a custom value; precut only
  name text,                   -- description, mainly for yardage ("navy flannel")
  fabric_type text,            -- cotton, flannel, minky, ...
  qty numeric(8,3) not null check (qty >= 0),
  collection text,
  maker text,
  notes text,
  date_added date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index fabrics_user on fabrics (user_id);

create table fabric_categories (
  fabric_id uuid not null references fabrics(id) on delete cascade,
  category_id uuid not null references categories(id) on delete cascade,
  primary key (fabric_id, category_id)
);

create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  name text not null,
  type text not null,          -- key from src/lib/projectTypes.ts
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'finished')),
  finished_size text not null,
  block_size text,
  date_started date,
  date_finished date,
  main_image_id uuid,          -- FK added after project_images exists, on delete set null
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table project_components (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  component text not null,     -- precut_yardage, background, backing, border, binding, interfacing, batting, zipper, other
  label text,                  -- for "other"
  required boolean not null default false,
  unit text not null check (unit in ('yards', 'precuts', 'each')),
  qty_needed numeric(8,3),     -- null = not filled in yet
  sort_order int not null default 0
);

create table allocations (
  id uuid primary key default gen_random_uuid(),
  component_id uuid not null references project_components(id) on delete cascade,
  fabric_id uuid references fabrics(id) on delete set null,
  qty numeric(8,3) not null check (qty > 0),
  qty_deducted numeric(8,3),   -- set on Finish
  fabric_snapshot text,        -- set on Finish: "Charm Pack · Laguna Sunrise"
  created_at timestamptz not null default now()
);

create table project_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  url text not null,           -- Vercel Blob URL
  pathname text not null,      -- Blob pathname, for deletes
  caption text,
  is_completed_photo boolean not null default false,
  created_at timestamptz not null default now()
);

create view fabric_summary as
  select f.*,
         coalesce(sum(a.qty) filter (where p.status <> 'finished' and a.qty_deducted is null), 0) as spoken_for,
         coalesce(array_agg(distinct p.name) filter (where p.status <> 'finished' and a.qty_deducted is null), '{}') as project_names
  from fabrics f
  left join allocations a on a.fabric_id = f.id
  left join project_components c on c.id = a.component_id
  left join projects p on p.id = c.project_id
  group by f.id;
-- Check with EXPLAIN that `where user_id = $1` on this view is applied before the aggregate.
-- If it isn't, rewrite it with a lateral subquery per fabric so one user's request never sums every user's rows.

-- Postgres does not index foreign keys automatically. Each migration that adds a table adds these:
create index projects_user on projects (user_id);
create index project_components_project on project_components (project_id);
create unique index allocations_component on allocations (component_id, fabric_id);  -- one row per fabric per item; setting more aside adds to it
create unique index project_components_one_each on project_components (project_id, component) where component <> 'other';
create index allocations_fabric on allocations (fabric_id);
create index fabric_categories_category on fabric_categories (category_id);
create index project_notes_project on project_notes (project_id, created_at desc);
create index project_images_project on project_images (project_id);
```

### Entity relationships

```
user 1──* fabrics *──* categories (fabric_categories)
user 1──* projects 1──* project_components 1──* allocations *──1 fabrics (nullable)
projects 1──* project_notes
projects 1──* project_images   (projects.main_image_id → one of them)
```

---

## 🧱 Tech Stack

| Category | Choice | Notes |
| --- | --- | --- |
| ⚛️ Front end | [React](https://react.dev/) + [Vite](https://vite.dev/) | Single-page app, [React Router](https://reactrouter.com/) |
| 🟦 Language | [TypeScript](https://www.typescriptlang.org/docs/) | Strict mode, front end and API |
| 🔄 Server data | [TanStack Query](https://tanstack.com/query/latest) | Caching, re-fetching, optimistic updates with rollback; persisted to the device for offline reading |
| ⚡ API | [Vercel Functions](https://vercel.com/docs/functions) | `api/*.ts`, Node runtime |
| 🐘 Database | [Neon](https://neon.tech/docs) Postgres | `development` and `production` branches |
| 🔌 DB driver | [`@neondatabase/serverless`](https://neon.tech/docs/serverless/serverless-driver) | `sql` tagged template + `Pool` for transactions; plain SQL migrations |
| 🔐 Auth | [Better Auth](https://www.better-auth.com/docs) | Email/password + Google, password reset, tables in Neon |
| 📧 Email | [Resend](https://resend.com/docs) | Confirm-your-email and password reset emails |
| 🖼️ Photos | [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) | Client uploads, resized in the browser first |
| 🎨 Styling | Plain CSS + CSS Modules | Tokens ported from the prototype; Google Fonts Young Serif + Atkinson Hyperlegible |
| ✅ Validation | [Zod](https://zod.dev/) | Shared schemas for forms and API |
| 📱 PWA | [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) | Manifest, icons, service worker |
| 🧪 Unit testing | [Vitest](https://vitest.dev/) | API handlers and utilities, not components |
| 🚀 Hosting | [Vercel](https://vercel.com/docs) | Hobby plan, HTTPS |

---

## 🔌 Architecture

### System overview

```
Browser / installed PWA (React SPA, static on Vercel)
   │  fetch via src/lib/api.ts (session cookie)
   ▼
Vercel Functions  api/*.ts ──► requireUser() ──► Neon Postgres
   ├─ /api/auth/*     Better Auth handler
   ├─ /api/fabrics, categories, projects, components, allocations, notes, images
   └─ /api/upload     Blob client-upload token ──► Vercel Blob (photo goes straight from the browser)
```

### 🔐 Auth flow

1. Sign up / sign in with email + password or Google on `/signin`, `/signup` (`src/lib/authClient.ts`).
2. Email sign-up sends a confirm link (Resend) and shows `/check-email`; sign-in is refused until the link is used (`requireEmailVerification`). The link signs her in and lands on `/stash`. Google accounts are confirmed by Google. Google links to an existing password account only when that account's email is confirmed (Better Auth's default; never set `trustedProviders`).
3. Better Auth stores the session in Neon and sets an HTTP-only, `Secure`, `SameSite=Lax` cookie with a long expiry. Its session cookie cache is on (about 5 minutes) so `requireUser()` doesn't hit the database on every request.
4. `RequireAuth` redirects signed-out users to `/signin`; every `/api` function calls `requireUser()` and scopes queries to that user. Every write (POST/PUT/DELETE) must send `Content-Type: application/json` and an `Origin` equal to `BETTER_AUTH_URL`, otherwise 403 (checked in `api/_lib/http.ts`).
5. Better Auth rate limits sign-in, sign-up, reset and resend, keyed on the client IP from Vercel's `x-forwarded-for` / `x-real-ip` headers (`advanced.ipAddress.ipAddressHeaders`).
6. If `ALLOWED_EMAILS` is set, account creation for other emails is refused (empty in production: sign-up is open).
7. Forgot password: `/forgot-password` asks Better Auth for a reset; it emails a 1-hour link to `/reset-password?token=…` through Resend (sent in the background, same reply whether or not the account exists). Saving the new password signs out every other device.

### 🧮 Stash read flow

1. A page reads its data through a TanStack Query hook (`useFabrics` → `/api/fabrics`, every fabric from `fabric_summary` with categories and project names; `useProjects` → `/api/projects`, cards with progress). Pages share the cached result, so moving between Stash, Projects and Shopping doesn't reload, and it re-fetches when the app comes back to the front.
2. Filtering and sorting run in the browser through pure functions in `src/lib/filters.ts`, driven by the URL query string.
3. Every change (`useMutation`) invalidates the queries it affects; quick ones (assigning fabric) update the screen first and roll back on failure.
4. **Offline**: the `fabrics` and `projects` queries are saved to the device (`PersistQueryClientProvider`, keyed to the signed-in user, kept up to 30 days). With no signal the pages show that copy read-only with "You're offline. Showing your list from …". The service worker never caches `/api/*`; the saved copy lives only in the app's own storage and is wiped on sign-out.

### ✅ Finish flow

1. Project page → Finish → `ConfirmSheet` → `POST /api/projects?id=…&action=finish` with `today`.
2. One transaction (see [Stash Rules](#-stash-rules)); returns a report.
3. The result screen shows the report and offers "Add a photo of the finished project?".

### 🖼️ Photo flow

1. `src/lib/imageResize.ts` shrinks the photo (max ~1600px, JPEG ~0.8).
2. `@vercel/blob/client` `upload()` asks `/api/upload` for a token (session and project ownership checked), then uploads straight to Blob.
3. The client saves the returned URL with `POST /api/images`; deleting an image deletes the Blob too, and deleting a project deletes all of its Blobs (`del()` on its `projects/<id>/` files) before the rows.
4. There is no fallback to uploading the original photo: if resizing fails she gets a plain error. Re-drawing on a canvas strips EXIF, including GPS location.
5. The Blob store is private: photos are never served from Blob URLs, only through `GET /api/images?id=`, which checks the session and ownership.

### 🚧 Account limits

Sign-up is open, so each account has caps, checked in the API before inserting (count in the same query or transaction) and returned as a 400 with a plain message:

| Item | Limit |
| --- | --- |
| Fabrics | 5,000 |
| Projects | 500 |
| Categories | 100 |
| Items (components) per project | 50 |
| Notes per project | 200 |
| Photos | 30 per project, 500 per account |

The limits live in one file, `src/lib/limits.ts`, shared by the API and the UI.

---

## 🎨 UI / UX

The prototype is the reference (see [Prototype](#-prototype)); decisions are in `PLAN.md` "Look and feel".

- Homemade craft-notebook look: Young Serif headings, Atkinson Hyperlegible body at 17px, muslin / spruce / rust palette, warm browns in dark mode, 6px corners, flat 1px borders, no soft shadows or floating buttons.
- Light and dark mode: Automatic (follows the phone) / Light / Dark, header toggle and Menu → Appearance, stored on the device.
- Backgrounds: Mom's quilt photos at full strength behind each main page (navy flowers: Welcome, sign-in, Projects; triangles: Stash, Shopping), with loose text on solid panels. No background setting (decided 2026-11-30).
- Generated fabric swatches and project patchwork placeholders (`src/lib/swatches.ts`).
- Bottom nav on phones (Stash · Projects · Shopping), top tabs at ≥900px. Sheets on phones, centred panels on wide screens. In-page confirmations only.

### Pages

| Route | Page |
| --- | --- |
| `/` | Welcome (signed-in users go to `/stash`) |
| `/signin`, `/signup`, `/check-email`, `/forgot-password`, `/reset-password` | Auth |
| `/stash?q=&kind=&cat=&sort=…` | Stash list / table |
| `/stash/new`, `/stash/:id` | Fabric form |
| `/projects?view=ongoing\|finished&…` | Project cards |
| `/projects/new` | New project form |
| `/projects/:id` | Project page (info, still needed, already have, photos, notes) |
| `/shopping` | Shopping list |

---

## 📁 Project Structure

```
index.html                  # theme script before first paint, fonts
vite.config.ts              # React + vite-plugin-pwa
vercel.json                 # /api/auth/* → the Better Auth handler, SPA rewrite (paths without a dot, except /api and Vite dev paths → index.html), headers
api/
  _lib/
    db.ts                   # Neon sql + Pool
    auth.ts                 # Better Auth config + requireUser()
    env.ts                  # Zod-validated server env
    email.ts                # Resend: confirm-your-email and password reset emails
    authLinks.ts            # links in emails, built from BETTER_AUTH_URL + token
    http.ts                 # json(), method switch, error → status
    rows.ts                 # snake_case rows → camelCase view types, toQty()
    fabricQueries.ts        # fabric + category SQL shared by api/fabrics.ts, api/categories.ts and the seed
  _tests/                   # handler tests (fabrics.test.ts, ...); underscore so Vercel never deploys them
  auth/[...all].ts          # Better Auth handler
  fabrics.ts  categories.ts  projects.ts  components.ts  allocations.ts
  notes.ts  images.ts  upload.ts
db/
  migrations/NNN-name.sql
  seed.ts                   # demo user + prototype sample data (development only)
  seedData.ts               # the prototype's sample stash
scripts/
  migrate.ts                # applies db/migrations in order
  seedLib.ts                # seedRefusal(): the seed only runs against DEMO_SEED_HOST
src/
  main.tsx  App.tsx         # router
  pages/                    # Landing, SignIn, SignUp, ForgotPassword, ResetPassword, Stash, FabricForm, Projects, NewProject, ProjectDetail, ShoppingList
  components/               # layout/, stash/, projects/, shopping/, landing/ + shared (ConfirmSheet, Sheet, QtyInput, FabricPicker, FilterBar, CategoryInput, PhotoGrid, NotesList, RequireAuth, ThemeToggle, BottomNav)
  hooks/                    # TanStack Query hooks per resource (useFabrics, useProjects, useProject, ...), useOnline
  lib/
    api.ts                  # fetch wrapper
    queryClient.ts          # QueryClient, offline persister, clear on sign-out
    queryKeys.ts            # query key factory
    authClient.ts           # Better Auth React client
    fractions.ts            # parseQty / formatQty
    projectTypes.ts         # component templates per type
    filters.ts              # pure filter/sort for fabrics & projects
    stash.ts                # still need / progress helpers
    shopping.ts             # shopping list, size hints, "Add it to my stash" pre-fill
    dates.ts                # localToday, formatting
    swatches.ts             # generated swatches + patchwork
    imageResize.ts
    theme.ts                # Automatic / Light / Dark
    validations/
  styles/tokens.css  base.css
  types/
public/
  images/                   # quilt photos (navy flowers, triangles)
  icons/                    # PWA icons
prototype/                  # clickable front-end-only prototype (not app code)
```

---

## 🔑 Environment Variables

```bash
# Database (Neon)
DATABASE_URL=              # pooled connection (functions)
DATABASE_URL_UNPOOLED=     # direct connection (migrations)
DEMO_SEED_HOST=            # host of the development DATABASE_URL; the seed refuses any other

# Better Auth
BETTER_AUTH_SECRET=        # random, at least 32 characters
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
ALLOWED_EMAILS=            # optional, comma-separated; empty = anyone can sign up (production: empty)

# Email (Resend)
RESEND_API_KEY=
EMAIL_FROM="Quilt My Stash <onboarding@resend.dev>"   # a verified domain's address in production

# Photos (Vercel Blob)
BLOB_STORE_ID=            # private store; with Vercel's OIDC token (VERCEL_OIDC_TOKEN in .env.local, automatic on Vercel)
BLOB_WEBHOOK_PUBLIC_KEY=
```

No `VITE_*` variables are needed: the API is same-origin.

---

## 🗂️ Development Workflow

- 🌿 One branch per feature (`feature/[name]`) or fix (`fix/[name]`)
- 📝 Each feature starts as a spec in `context/features/`, loaded with `/feature load <spec>`
- 💻 `vercel dev` runs Vite and the functions together on http://localhost:3000 (`npm run dev` is Vite alone, for UI-only work)
- 🐘 Neon `development` branch for local work; `production` only for the deployed app
- 🧪 Vitest unit tests for API handlers and utilities (`npm test`), especially fractions, filters and Finish
- 🎨 Compare each screen with the prototype (`/prototype run`) at 375px in light and dark mode
- ✅ `npm run lint`, `npm test` and `npm run build` must pass before committing

---

## 🚀 Deploying

Filled in by spec 22. Planned:

- Vercel project linked to the GitHub repo; every push to `main` deploys to production.
- Build command runs migrations first (`npm run vercel-build` = `npm run db:migrate && npm run build`) against the Neon `production` branch. `scripts/migrate.ts` refuses to run on a Vercel build unless `VERCEL_ENV` is `production`, so a Preview build of an unmerged branch can never change the production database. (On a Preview build, migrate prints "skipped" and the build carries on.)
- Migrations must be backward-compatible with the code that is live while they run (expand, then contract): add new columns/tables first, and remove old ones in a later deploy.
- **Backups**: a daily snapshot schedule on the Neon `production` branch, plus Mom's own "Download my stash" CSV. Restore steps (Neon snapshot restore, or point-in-time restore within the plan's window) written here in spec 22.
- **Security headers** in `vercel.json`: `Content-Security-Policy` (`default-src 'self'`; fonts from `fonts.googleapis.com` / `fonts.gstatic.com`; images from `'self'`, `data:`, `blob:` and the Blob store host; `connect-src 'self'` plus the Blob upload host; the inline theme script by hash; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- Vercel Hobby limits the number of functions per deployment: 12 without a framework (checked 2026-12-01, vercel.com/docs/functions/runtimes). `api/` is planned at 11 files (auth, me, health, fabrics, categories, projects, components, allocations, notes, images, upload); keep it under the limit by merging resources into fewer files rather than adding new ones (the CSV export is built in the browser, not a function).
- Production variables live only in Vercel (Production environment), never in `.env`. `DEMO_SEED_HOST` is never set there.
- Google OAuth client gets the live origin and `https://<domain>/api/auth/callback/google`.
- Resend needs a verified sending domain so reset emails reach Mom (`onboarding@resend.dev` only delivers to the Resend account owner); `EMAIL_FROM` uses that domain.
- Preview deployments need their own Neon branch before use.

---

## 🖼️ Prototype

- **Source:** `prototype/sewing-stash.html` (single file, inline CSS/JS), `prototype/README.md` for layout and the change list.
- **Run:** `/prototype run` (or `node prototype/serve.mjs` → http://localhost:8765).
- **Mom's shared link:** https://claude.ai/artifact/Jmx6rfNaHqQBHFihu1kucq — republish with `/prototype publish`, never to a new link.
- Read it for **layout, spacing, copy, colours and behaviour**; rebuild screens in React. Useful pieces to port: the tokens in its `<style>`, `parseQty` / `fmtNum`, `swatchCss` / `patchwork`, `COMP` / `TYPES`, `finishProject`, `PAGE_PHOTOS` / `photoFor`, `bunting`, and `seed()` for demo data.

---

## 🧭 Roadmap

Each item is one spec in `context/features/`, built in order with `/feature load <name>` (for example `/feature load 01-project-setup-spec`). Each is sized to fit comfortably in one session.

### 🟢 Phase 1 — Foundations

- [x] Clickable prototype and Mom's feedback
- [x] `01-project-setup-spec`: Vite + React + TS, router, tokens and fonts, theme, Vitest, Vercel config, git
- [x] `02-fractions-lib-spec`: `parseQty` / `formatQty` and units
- [x] `03-database-setup-spec`: Neon branches, driver, migrations runner, env
- [x] `04-auth-email-password-spec`: Better Auth, `requireUser`, sign-in/up, route guard
- [x] `05-auth-google-allowlist-spec`: Google sign-in, account linking, `ALLOWED_EMAILS`
- [x] `06-auth-password-reset-spec`: Resend, email verification (`/check-email`), forgot / reset password pages
- [x] `07-app-shell-spec`: header, nav, menu, appearance, backgrounds, sheets
- [x] `08-landing-page-spec`: Welcome hero, "A look inside", install tip

### 🟡 Phase 2 — Stash

- [x] `09-fabrics-backend-spec`: fabrics, categories, API, seed
- [x] `10-stash-page-spec`: cards, desktop table, swatches
- [x] `11-fabric-form-spec`: add/edit/delete fabric, `QtyInput`, `CategoryInput`
- [x] `12-stash-filters-spec`: `filters.ts`, `FilterBar`, URL state

### 🟠 Phase 3 — Projects

- [x] `13-projects-backend-spec`: projects, components, allocations, `fabric_summary`, templates, automatic dates
- [x] `14-projects-page-spec`: Ongoing / Finished cards, filters
- [x] `15-new-project-form-spec`: type dropdown + component checklist
- [x] `16-project-page-spec`: info, still needed / already have, `FabricPicker`, edit items
- [x] `17-finish-project-spec`: deduction transaction and report
- [x] `18-project-notes-spec`: notes list
- [x] `19-project-photos-spec`: Blob uploads, main photo, finished photo

### 🟣 Phase 4 — Shop and launch

- [x] `20-shopping-list-spec`: everything still needed
- [x] `21-pwa-spec`: installable app
- [ ] `22-deploy-spec`: Vercel + Neon production, her phone's home screen

### 🔮 Future Enhancements

- [ ] Her own project photos as page backgrounds
- [ ] "Delete my account" (with its photos), worth adding now that sign-up is open
- [ ] More project types (table topper, …) — a one-line addition in `projectTypes.ts`

---

## ❓ Open Questions

None right now. Settled 2026-11-30: Mom approved the design critique changes and the "Check your email" page; the background is her quilt photos with no setting; fabrics use generated swatches, not photos.

---

## 📚 Resources

- [Vite](https://vite.dev/guide/) · [React Router](https://reactrouter.com/) · [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) · [TanStack Query](https://tanstack.com/query/latest) · [persistQueryClient](https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient)
- [Vercel Functions](https://vercel.com/docs/functions) · [Vite on Vercel](https://vercel.com/docs/frameworks/vite) · [Vercel Blob client uploads](https://vercel.com/docs/storage/vercel-blob/client-upload)
- [Neon serverless driver](https://neon.tech/docs/serverless/serverless-driver) · [Neon branching](https://neon.tech/docs/introduction/branching)
- [Better Auth](https://www.better-auth.com/docs) · [PostgreSQL / Kysely adapter](https://www.better-auth.com/docs/adapters/postgresql) · [Email & password (reset)](https://www.better-auth.com/docs/authentication/email-password)
- [Resend](https://resend.com/docs) · [Verify a domain](https://resend.com/docs/dashboard/domains/introduction)
- [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) · [Young Serif](https://fonts.google.com/specimen/Young+Serif)
