# AI Interaction Guidelines

## Communication

- Be concise and direct
- Explain non-obvious decisions briefly
- Ask before large refactors or architectural changes
- Don't add features not in the project spec
- Never delete files without clarification

## Workflow

This is the common workflow that we will use for every single feature/fix:

1. **Document** - Document the feature in @context/current-feature.md (`/feature load <spec>`).
2. **Branch** - Create new branch for feature, fix, etc
3. **Implement** - Implement the feature/fix that I create in @context/current-feature.md, matching the prototype screen it belongs to
4. **Test** - Write or update Vitest unit tests for any new or changed `api/` handlers and `src/lib` utilities, and run `npm test`. Verify it works in the browser with `vercel dev`, at 375px and in both light and dark mode. Run `npm run build` and fix any errors
5. **Iterate** - Iterate and change things if needed
6. **Commit** - Only after tests and build pass and everything works
7. **Merge** - Merge to main
8. **Delete Branch** - Delete branch after merge
9. **Review** - Review AI-generated code periodically and on demand (`code-scanner`, `auth-auditor`, `stash-math-reviewer`, `ui-reviewer`).
10. Mark as completed in @context/current-feature.md and add to history

Do NOT commit without permission and until the tests and build pass. If either fails, fix the issues first.

## Branching

We will create a new branch for every feature/fix. Name branch **feature/[feature]** or **fix/[fix]**, etc. Ask to delete the branch once merged.

## Commits

- Ask before committing (don't auto-commit)
- Use conventional commit messages (feat:, fix:, chore:, etc.)
- Keep commits focused (one feature/fix per commit)
- Never put "Generated With Claude" or a Claude co-author line in the commit messages

## When Stuck

- If something isn't working after 2-3 attempts, stop and explain the issue
- Don't keep trying random fixes
- Ask for clarification if requirements are unclear

## Code Changes

- Make minimal changes to accomplish the task
- Don't refactor unrelated code unless asked
- Don't add "nice to have" features
- Preserve existing patterns in the codebase
- The app follows the prototype. If a feature needs a design decision the prototype doesn't settle, ask, and say whether it should be tried in the prototype first so Mom can see it

## The Prototype

- `prototype/` is a front-end-only design prototype, not app code. Don't add a backend, build step or dependencies to it, and don't import from it.
- When a prototype change settles a design decision, record it in `PLAN.md`, `prototype/README.md` and (if it changes a screen or rule) `context/project-overview.md`, and republish to Mom's existing link (`/prototype publish`).

## Code Review

Review AI-generated code periodically, especially for:

- Security (session checks in every `/api` function, input validation, every query scoped to the user)
- Stash math (fractions, spoken-for, the Finish deduction)
- Readability for Mom (text size, plain wording, tap targets, light and dark mode)
- Performance (N+1 requests, oversized photos)
- Logic errors and edge cases
- Patterns that don't match the rest of the codebase
