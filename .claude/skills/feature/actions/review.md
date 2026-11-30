# Review Action

1. Read current-feature.md to understand the goals
2. Review all code changes made for this feature
3. Check for:
   - ✅ Goals met
   - ❌ Goals missing or incomplete
   - ⚠️ Code quality issues or bugs
   - 🔒 Every `/api` function calls `requireUser()` and every query is scoped to the session user (child tables through their parent's `user_id`)
   - 🧵 Quantities parsed and shown only through `src/lib/fractions.ts`; spoken-for / still-need come from the `fabric_summary` view or the shared helpers, not ad-hoc sums
   - 👵 Matches the prototype; text is large and plain, tap targets ≥ 44px, in-page confirmations only (no `alert` / `confirm`)
   - 🌗 Works in light and dark mode and at 375px
   - 🧪 Adequate test coverage for new `api/` handlers and `src/lib` utilities
   - 🚫 Scope creep (code beyond goals)
4. Final verdict: Ready to complete or needs changes
