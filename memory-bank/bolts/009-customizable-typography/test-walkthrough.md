---
stage: test
bolt: 009-customizable-typography
created: 2026-12-03T20:00:30Z
---

## Test Walkthrough: Customizable Site-Wide & Per-Section Typography

### Test Execution Summary

- **TypeScript (`npm run typecheck`)**: Passed (`0` errors)
- **ESLint (`npm run lint`)**: Passed (`0` errors)
- **Production Build (`npm run build`)**: Passed (`36` routes including `/api/site-settings/typography` and all 8 self-hosted Google Fonts)
- **Automated Test Suite (`npm run test:coverage`)**: Passed — **79 / 79 tests** across **21 test files** (`90.36%` overall statement/line coverage, `97.90%` function coverage; `typography.ts` at `99.48%` statements / `100%` functions; `drizzle-site-settings-repo.ts` at `100%`)

### New & Updated Test Coverage

- ✅ `tests/unit/typography-domain.test.ts`:
  - Validates the 8 curated self-hosted fonts, size scales, hex color normalization, global CSS custom property output, and empty-override normalization to `undefined`.
  - Verifies strict rejection of unknown fonts, invalid size tokens, and CSS-injection color payloads (`expression(...)`, `url(javascript:...)`, `rgb(...)`).
- ✅ `tests/unit/ui-shell-and-cms-renderer.test.ts`:
  - Verifies `SectionRenderer` wraps blocks in `.lbw-section-styled` with exact `data-has-*` attributes and scoped CSS custom properties only when per-section typography overrides are present.
- ✅ `tests/integration/site-typography-api.test.ts`:
  - Verifies public `GET /api/site-settings/typography` returns defaults on a clean database, unauthenticated `PUT`/`DELETE` reject with HTTP `401`, invalid hex colors reject with HTTP `400`, authenticated `PUT` persists and reads back, `DELETE` resets to brand defaults, and `PATCH /api/sections/[id]` persists and clears per-section typography overrides live.
