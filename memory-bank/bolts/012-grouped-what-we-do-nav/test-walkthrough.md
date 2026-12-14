---
stage: test
bolt: 012-grouped-what-we-do-nav
created: 2026-12-14T19:44:30Z
---

## Test Walkthrough: Group Projects, Programs & Events Under "What We Do"

### Test Execution Summary

- **TypeScript (`npm run typecheck`)**: Passed (`0` errors)
- **ESLint (`npm run lint`)**: Passed (`0` errors)
- **Automated Test Suite (`npm test`)**: Passed — **79 / 79 tests** across **21 test files**
- **Production Build (`npm run build`)**: Passed (`36` routes)

### Updated Test Coverage

- ✅ `tests/unit/ui-shell-and-cms-renderer.test.ts`:
  - Verified top-level navigation keys are `['home', 'about', 'what-we-do', 'resources', 'contact', ...custom]`.
  - Verified `what-we-do` nests **Projects** (`/projects`), **Programs** (`/programs`), and **Events** (`/events`).
  - Verified `isNavItemActive` highlights **What We Do** on `/projects`, `/programs`, and `/events`, while remaining `false` on unrelated routes.
