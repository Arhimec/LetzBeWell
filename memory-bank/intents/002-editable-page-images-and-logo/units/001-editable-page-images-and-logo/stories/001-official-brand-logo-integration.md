---
id: 001-official-brand-logo-integration
unit: 001-editable-page-images-and-logo
intent: 002-editable-page-images-and-logo
status: complete
priority: must
created: 2026-12-03T18:40:00.000Z
assigned_bolt: 008-editable-page-images-and-logo
implemented: true
---

# Story: 001-official-brand-logo-integration

## User Story

**As a** public visitor or LetzBeWell team member  
**I want** the website header, footer, hero brand card, 404 page, and browser tab icon to display LetzBeWell's official circular logo artwork  
**So that** the live site matches the organization's real brand identity everywhere  

## Acceptance Criteria

- [ ] **Given** the uploaded logo artwork, **When** bundled in the app at `public/images/letzbewell-logo.jpg` and `src/app/icon.jpg`, **Then** `src/app/icon.svg` is removed and the official logo serves cleanly both locally and inside the Cloud Run standalone Docker image (`COPY --from=builder /app/public ./public`)
- [ ] **Given** `BrandHeaderLogo`, `BrandHeroLockup`, and `NotFoundPage`, **When** rendered, **Then** the official circular logo image renders crisply alongside the 3-tone `LetzBeWell` wordmark (`#37BC94`, `#EBAF06`, `#241F1A`) and `Education & Well-Being • Luxembourg` subtitle
- [ ] **Given** existing imports of `HeartSunLeafEmblem`, **When** compiled and tested, **Then** all imports remain backward-compatible and TypeScript/ESLint/Vitest pass cleanly
