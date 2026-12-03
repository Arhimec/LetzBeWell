---
stage: test
bolt: 008-editable-page-images-and-logo
created: 2026-12-03T18:53:00Z
---

## Test Walkthrough: Editable Page Images & Official Brand Logo

### Test Execution Summary

- **TypeScript (`npm run typecheck`)**: Passed (`0` errors)
- **ESLint (`npm run lint`)**: Passed (`0` errors)
- **Production Build (`npm run build`)**: Passed (`35` routes, static `/icon.jpg` generated cleanly)
- **Automated Test Suite (`npm run test:coverage`)**: Passed — **74 / 74 tests** across **19 test files** (`89.91%` overall statement/line coverage, `97.76%` function coverage; `block-schemas.ts` at `98.43%` statements / `100%` functions)

### New & Updated Test Coverage

- ✅ `tests/unit/ui-shell-and-cms-renderer.test.ts`:
  - Verifies `BrandHeaderLogo` and `BrandHeroLockup` render the official circular logo asset (`/images/letzbewell-logo.jpg`) alongside the 3-tone `LetzBeWell` wordmark (`#37BC94`, `#EBAF06`, `#241F1A`) and Luxembourg subtitle.
  - Verifies custom uploaded images render cleanly across `hero`, `rich_text` (with caption), `feature_cards`, `cta_banner`, and `team_grid` (both featured and regular profiles), replacing fallback logo/initials when present and falling back gracefully when omitted.
- ✅ `tests/unit/page-cms-domain.test.ts`:
  - Verifies backward compatibility for existing blocks without image fields, valid `/api/media/<uuid>` image metadata, normalization of cleared empty strings to `undefined`, and rejection of unsafe `javascript:` image URLs across CMS blocks.
- ✅ `tests/integration/ui-cms-workflows.test.ts`:
  - Verifies authenticated live editing on an existing seeded Home Hero section (`PATCH /api/sections/[id]`) to attach a custom photo, render it live, clear it back to empty, and restore the official logo fallback.

### Acceptance Criteria Verification

- ✅ Official LetzBeWell logo serves at `/images/letzbewell-logo.jpg` and `/icon.jpg` (legacy `icon.svg` removed) and is copied into the Docker standalone runner image.
- ✅ Editors can upload, replace, and remove photos on Hero, Rich Text, Feature Cards, CTA Banner, Team Grid, Image Gallery, and Create/Edit Project forms.
- ✅ Existing live CMS blocks remain 100% backward-compatible with zero migration breakage.
