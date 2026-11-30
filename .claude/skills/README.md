# Skills

Custom Claude Code skills (slash commands) for Quilt My Stash. Each skill has its own subfolder with a `SKILL.md` file.

- `feature/` - Main workflow command for loading, starting, reviewing, testing and completing features
- `prototype/` - Runs, checks and republishes the clickable prototype to Mom's shared link
- `research/` - Generates documentation from research spec files into the `docs/` folder
- `cleanup/` - Runs housekeeping tasks like finding unused imports, stale TODOs and orphaned files
- `list-components/` - Simple utility to list React component files with descriptions
- `modern-web-guidance/` - Google Chrome / Edge / Firefox / MDN guidance on modern HTML, CSS and browser JS (installed with `npx modern-web-guidance@latest install`; update with `npx modern-web-guidance@latest update`, pinned in `skills-lock.json`). Don't edit its files by hand
- `impeccable/` - Design review and refinement commands (`/impeccable critique`, `audit`, `polish`, `layout`, …) by Paul Bakaus. Installed with `npx impeccable install --providers=claude --scope=project`; update with `npx impeccable update`. Its design-detector hooks are in `.claude/settings.local.json` (`/impeccable hooks off` to stop them) and it keeps run data in `.impeccable/`. Don't edit its files by hand. Use it on the prototype or app screens, honouring the decisions in `PLAN.md` "Look and feel"

## Agents

Defined in `.claude/agents/`:

- `code-scanner` - Security, performance and code quality scan of the whole codebase
- `ui-reviewer` - Reviews app screens with Playwright for Mom's readability, phone usability, light/dark mode and match with the prototype
- `auth-auditor` - Security audit of the Better Auth setup, the `/api` functions' session checks and data ownership
- `stash-math-reviewer` - Checks fraction parsing/formatting, spoken-for and still-need totals, the Finish deduction transaction and automatic dates
- `impeccable-*` (asset-producer, documenter, finish-reviewer, manual-edit-applier, motion-reviewer) - Installed with the `impeccable` skill and used by its commands; don't edit by hand
