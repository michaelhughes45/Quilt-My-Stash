---
name: cleanup
description: Clean up project housekeeping tasks (add "run" to execute fixes)
argument-hint: run|check
---

Review the codebase for cleanup tasks:

1. Make sure that the history in @context/current-feature.md is in order from oldest to newest
2. Find unnecessary console.log statements in `src/` and `api/`
3. Find unused imports
4. Check for stale TODO comments
5. Find orphaned/unused files (including unused photos in `public/images/` and `prototype/images/`)
6. Check that context files (`context/*.md`, `PLAN.md`, `prototype/README.md`) match actual project state
7. Check if `.env.example` lists every variable the code reads (`api/_lib/env.ts`, `import.meta.env.VITE_*`), and that the variables in Vercel's Production environment match by name. If something is missing, tell me.
8. Find `@ts-ignore` / `@ts-expect-error` comments that might be stale
9. Find quantity math or formatting that bypasses `src/lib/fractions.ts` (`parseFloat` on a qty field, `toFixed` on yards, hand-written "½")
10. Find SQL built by string concatenation instead of parameterized `sql` tagged templates
11. Find hard-coded colours in components or CSS outside `src/styles/tokens.css`

**Mode: $ARGUMENTS**

If no argument or argument is "check":

- Only report findings, don't modify anything
- List what WOULD be cleaned up

If the argument is "run" or "fix":

- First, report all findings with numbered items
- Then ask: "Which items would you like me to fix? (enter numbers like 1,3,5 or 'all' or 'none')"
- Wait for user response before making any changes
- Only fix the items the user specifies
- Report what you changed
