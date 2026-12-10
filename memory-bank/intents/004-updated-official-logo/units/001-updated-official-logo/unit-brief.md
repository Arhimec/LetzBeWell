---
unit: 001-updated-official-logo
intent: 004-updated-official-logo
unit_type: frontend
default_bolt_type: simple-construction-bolt
phase: inception
status: complete
created: 2026-12-10T18:58:00.000Z
updated: 2026-12-10T18:58:00.000Z
---

# Unit Brief: Updated Official LëtzBeWell Logo (`001-updated-official-logo`)

## Purpose

Replace the previous circular JPG logo and favicon with the newly uploaded transparent-background `LëtzBeWell` PNG logo and harmonize header/footer/hero/404 brand lockups.

## Scope

### In Scope
- Optimized `public/images/letzbewell-logo.png` (`512 × 512` RGBA PNG) and `src/app/icon.png` (`256 × 256` RGBA PNG), removing legacy `.jpg` files
- Updated `src/components/brand/LetzBeWellLogo.tsx` (`OFFICIAL_LOGO_SRC`, `LetzBeWellEmblem`, `BrandHeaderLogo` with `Lëtz` `#EBAF06` + `BeWell` `#14979E`, and prominent `BrandHeroLockup`)
- Updated `src/app/not-found.tsx` emblem framing
- Updated unit and integration tests asserting `/images/letzbewell-logo.png` and `LëtzBeWell` lockup output

### Out of Scope
- Changes to CMS database content, page copy, or domain URLs

---

## Story Summary

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-updated-official-logo-and-wordmark` | Integrate new transparent PNG LëtzBeWell logo, favicon, and harmonized wordmark | Must | Planned |
