# Test Action

1. Read current-feature.md to understand what was implemented
2. Identify `api/` handlers and `src/lib` / `api/_lib` utility functions added or modified for this feature
3. Check if tests already exist for these functions
4. For functions without tests that have testable logic, write unit tests:
   - Create unit tests using Vitest
   - Focus on API handlers and utilities (not components)
   - Test happy path and error cases (401 without a session, 404 for another user's id, 400 for bad input)
   - Do not write tests just to write them. Use your best judgement
5. Run `npm test` to verify all tests pass
6. Report test coverage for the new feature code
