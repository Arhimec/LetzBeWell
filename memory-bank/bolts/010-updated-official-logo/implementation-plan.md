---
stage: plan
bolt: 010-updated-official-logo
created: 2026-12-10T18:58:00Z
---

## Implementation Plan: Updated Official LëtzBeWell Logo & Wordmark

### Objective

Replace the previous JPG brand logo and favicon with optimized transparent-background PNG versions of the newly provided **`LëtzBeWell`** emblem, harmonize header/footer wordmark styling (`Lëtz` `#EBAF06` + `BeWell` `#14979E`), refine the Hero lockup so the embedded logo text is not awkwardly duplicated, and verify with automated tests before redeploying Cloud Run.

### Deliverables

- **Optimized Transparent PNG Assets (`public/images/letzbewell-logo.png`, `src/app/icon.png`)**:
  - Resize the uploaded `1024 × 1024` RGBA PNG cleanly with macOS `sips` (preserving transparency) to `512 × 512` at `public/images/letzbewell-logo.png` (Retina-sharp, fast mobile load) and `256 × 256` at `src/app/icon.png`.
  - Remove legacy `public/images/letzbewell-logo.jpg` and `src/app/icon.jpg`.
- **Brand Lockup Components (`src/components/brand/LetzBeWellLogo.tsx`, `src/app/not-found.tsx`)**:
  - Update `OFFICIAL_LOGO_SRC` to `'/images/letzbewell-logo.png'`.
  - Update `LetzBeWellEmblem` (and backward-compatible `HeartSunLeafEmblem` export) to render the transparent PNG cleanly (`object-contain`, no forced white square background clipping).
  - Update `BrandHeaderLogo`: display the PNG emblem inside a clean subtle frame alongside **`Lëtz`** (`text-[#EBAF06]`) + **`BeWell`** (`text-[#14979E]`) and `Education & Well-Being • Luxembourg`.
  - Update `BrandHeroLockup`: display the new PNG emblem at a prominent hero scale (`w-44 h-44 sm:w-52 sm:h-52`) with `EDUCATION & WELL-BEING • LUXEMBOURG` cleanly below (omitting redundant second wordmark text since `LëtzBeWell` is part of the logo artwork itself).
  - Update `src/app/not-found.tsx` emblem frame so the transparent PNG renders crisply.
- **Automated Test Updates (`tests/unit/ui-shell-and-cms-renderer.test.ts`, `tests/integration/ui-cms-workflows.test.ts`)**:
  - Update logo path assertions from `/images/letzbewell-logo.jpg` → `/images/letzbewell-logo.png` and wordmark assertions to verify `Lëtz`, `BeWell`, `#EBAF06`, and `#14979E`.

### Verification Plan

- Run `npm run typecheck`, `npm run lint`, `npm run test:coverage`, and `npm run build` (confirming static `/icon.png` route and 0 errors).
- After Stage 3 approval, complete Bolt `010`, push to `origin/main`, redeploy Cloud Run `letzbewell-web`, and smoke-test `/images/letzbewell-logo.png` and `/icon.png` (`HTTP 200`).
