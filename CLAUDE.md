@AGENTS.md

# Quilt My Stash

A mobile-friendly fabric stash and quilt project tracker for Mom. It replaces her "Precuts in my stash" and "Quilt my stash" Google Sheets.

## Context Files

Read the following to get the full context of the project:

- `PLAN.md` - the product plan: every screen and every design decision Mom has made. Read it before building anything.
- @context/project-overview.md
- @context/coding-standards.md
- @context/ai-interaction.md
- @context/current-feature.md

Feature specs are in `context/features/` (numbered, built in order with `/feature load <spec>`). Skills and agents are listed in `.claude/skills/README.md`.

## Prototype

- **`prototype/`** holds the clickable, front-end-only prototype used to get Mom's feedback on the design. It is the reference for look and behaviour. See `prototype/README.md`.
  - Run: `/prototype run`, `node prototype/serve.mjs` → http://localhost:8765, or `preview_start` with name `prototype`.
  - Shared link: https://claude.ai/artifact/Jmx6rfNaHqQBHFihu1kucq. When changing the prototype, republish to this same URL with the Artifact tool (pass `url`), so the link Mom has stays current (`/prototype publish`).
- Don't add a backend to the prototype.

## Commands

- **Dev server (app + API)**: `vercel dev` (http://localhost:3000), or `preview_start` with name `app`. Needs `npx vercel link` once (done at the start of spec 03)
- **Front end only**: `npm run dev` (Vite)
- **Build**: `npm run build`
- **Lint**: `npm run lint`
- **Unit tests**: `npm test` (Vitest, single run) or `npm run test:watch`
- **Migrations**: `npm run db:migrate` · **Seed (development only)**: `npm run db:seed`

## Neon Database (MCP)

The Neon project is created in spec `03-database-setup-spec`. When using the Neon MCP tools, always target:

- **Project:** `quilt-my-stash` (ID: `young-dust-02189207`, Postgres 18, AWS US East 2)
- **Branch:** `development` (ID: `br-cold-wind-bdxrjop5`). `production` is `br-calm-wildflower-bdem60do`: never target it without my say-so

Rules:

- Always pass `project_id` and `branch_id` explicitly on every Neon MCP call. Never rely on the default branch, because the default is `production`.
- **Never read from or write to the `production` branch** unless I explicitly say "production" in my request.
- Even with production approved, confirm before running any write or destructive SQL (INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE) against it.
- Schema changes go through numbered files in `db/migrations/` applied with `npm run db:migrate`, not ad-hoc SQL. Production only gets them through the Vercel build.
- If a branch ID stops resolving (for example after a branch is recreated), look up the `development` branch by name with `list_branches` and stop to ask me. Don't fall back to the default branch.

## Working on this project

- The end user is Mom, so keep text large and plain, and keep tap targets big. Use in-page confirmations, never `alert` / `confirm`.
- Every design change must work in both **light and dark** mode and at **phone width (375px)**.
- The app must work on **both Android (Chrome) and iPhone (Safari)**. Mom has an Android phone.
- When a prototype change settles a design decision, also record it in `PLAN.md` (the "Clickable prototype" and "Look and feel" sections and the screen it affects), and add it to the change list in `prototype/README.md`.

**IMPORTANT:** Do not add Claude to any commit messages
