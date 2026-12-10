---
intent: 004-updated-official-logo
phase: inception
status: complete
created: 2026-12-10T18:58:00.000Z
updated: 2026-12-10T18:58:00.000Z
---

# Requirements: Updated Official LëtzBeWell Logo & Wordmark

## Intent Overview

Replace the previous circular logo artwork with the newly provided transparent-background RGBA PNG logo featuring two stylized teal and amber figures forming a heart around a sprouting leaf with the arched **`LëtzBeWell`** title, and align the header/footer wordmark to **`Lëtz`** (amber) + **`BeWell`** (teal) for cohesive brand presentation across the website and browser favicon.

## Functional Requirements

### FR-1: Official Transparent PNG Logo & Favicon Assets
- **Description**: Replace `public/images/letzbewell-logo.jpg` and `src/app/icon.jpg` with optimized transparent-background PNG assets (`public/images/letzbewell-logo.png` and `src/app/icon.png`) derived from the uploaded `1024 × 1024` logo artwork.
- **Acceptance Criteria**:
  - `public/images/letzbewell-logo.png` renders crisply on Retina screens while remaining lightweight for fast mobile loading.
  - `src/app/icon.png` replaces `src/app/icon.jpg` so Next.js serves the transparent PNG favicon across browser tabs.
  - Legacy `public/images/letzbewell-logo.jpg` and `src/app/icon.jpg` are cleanly removed.
- **Priority**: Must

### FR-2: Harmonized Header, Footer, Hero Lockup & 404 Brand Presentation
- **Description**: Update `LetzBeWellLogo.tsx` and `not-found.tsx` so all brand surfaces showcase the new logo cleanly without redundant text duplication in the hero card.
- **Acceptance Criteria**:
  - `BrandHeaderLogo` (Header & Footer) displays the new PNG emblem cleanly alongside **`Lëtz`** (`#EBAF06`) + **`BeWell`** (`#14979E`) and `Education & Well-Being • Luxembourg`.
  - `BrandHeroLockup` showcases the new PNG emblem at a prominent hero size (`w-44 h-44 sm:w-52 sm:h-52`) with `EDUCATION & WELL-BEING • LUXEMBOURG` directly below (avoiding duplicate wordmark text since `LëtzBeWell` is integrated into the artwork).
  - `NotFoundPage` displays the updated PNG emblem cleanly without clipping.
- **Priority**: Must
