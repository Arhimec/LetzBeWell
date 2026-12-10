---
id: 001-updated-official-logo-and-wordmark
unit: 001-updated-official-logo
intent: 004-updated-official-logo
status: complete
priority: must
created: 2026-12-10T18:58:00.000Z
assigned_bolt: 010-updated-official-logo
implemented: true
---

# Story: 001-updated-official-logo-and-wordmark

## User Story

**As a** visitor or LetzBeWell team member  
**I want** the website header, footer, hero showcase card, 404 page, and browser tab icon to display the new transparent PNG `LëtzBeWell` logo and matching amber/teal wordmark  
**So that** the live site reflects the latest brand artwork cleanly everywhere  

## Acceptance Criteria

- [ ] **Given** the uploaded `1024 × 1024` RGBA PNG logo, **When** installed as `public/images/letzbewell-logo.png` (`512 × 512`) and `src/app/icon.png` (`256 × 256`), **Then** legacy `letzbewell-logo.jpg` and `icon.jpg` are removed and `/images/letzbewell-logo.png` and `/icon.png` serve HTTP `200`
- [ ] **Given** `BrandHeaderLogo` in Header and Footer, **When** rendered, **Then** the transparent PNG logo renders crisply beside **`Lëtz`** (`#EBAF06`) + **`BeWell`** (`#14979E`) and `Education & Well-Being • Luxembourg`
- [ ] **Given** `BrandHeroLockup`, **When** rendered on the Home Hero card, **Then** the new PNG emblem displays prominently without duplicate wordmark text above `EDUCATION & WELL-BEING • LUXEMBOURG`
- [ ] **Given** the full build and test suite, **When** run, **Then** `typecheck`, `lint`, `build`, and all Vitest tests pass with 0 errors
