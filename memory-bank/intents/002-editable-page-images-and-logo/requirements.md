---
intent: 002-editable-page-images-and-logo
phase: inception
status: complete
created: 2026-12-03T18:40:00.000Z
updated: 2026-12-03T18:40:00.000Z
---

# Requirements: Editable Page Images & Official Brand Logo

## Intent Overview

Enhance the live LetzBeWell web platform with two high-impact branding and self-service content upgrades:
1. **Official Brand Logo Integration**: Replace the prototype SVG emblem with LetzBeWell's official circular logo artwork across the site header, footer, hero brand card, 404 page, and browser favicon, while preserving the 3-tone `LetzBeWell` wordmark (`#37BC94`, `#EBAF06`, `#241F1A`) and `Education & Well-Being • Luxembourg` subtitle.
2. **Editable Images on Existing Pages**: Empower authenticated Editors to upload, replace, and remove photos directly inside existing CMS page sections (Hero Banner, Rich Text, Feature Cards, CTA Banner, Team Member Profiles, and Image Galleries) as well as directly inside the Create/Edit Project modal—persisting images via `/api/media` to Google Cloud Storage (`GcsBlobStore` on Cloud Run) or local disk (`LocalDiskBlobStore` in dev).

## Business Goals

| Goal | Success Metric | Priority |
|------|----------------|----------|
| Authentic brand identity across all touchpoints | Official LetzBeWell logo renders crisply across header, footer, hero lockup, 404 page, and browser tab icon with zero broken image paths on Cloud Run | Must |
| Full self-service visual editing on existing pages | Authenticated Editors can upload, replace, or remove photos on any existing CMS block (`hero`, `rich_text`, `feature_cards`, `cta_banner`, `team_grid`, `image_gallery`) and Project cover in ≤ 30 seconds without developer help | Must |
| Zero downtime or data migration breakage | 100% of existing live SQLite CMS sections (without image fields) remain valid and render cleanly | Must |

---

## Functional Requirements

### FR-1: Official LetzBeWell Logo & Favicon Integration
- **Description**: Replace the legacy inline SVG emblem with the provided official LetzBeWell circular family/community artwork stored in `public/images/letzbewell-logo.jpg` and used as the app favicon (`src/app/icon.jpg`).
- **Acceptance Criteria**:
  - Header (`BrandHeaderLogo`), Footer (`BrandHeaderLogo compact`), Hero brand card (`BrandHeroLockup`), and 404 page (`NotFoundPage`) render the official logo image cleanly inside a crisp circular frame (`rounded-full object-cover`) without clipping or distortion.
  - The 3-tone wordmark (`Letz` `#37BC94`, `Be` `#EBAF06`, `Well` `#241F1A`) and `Education & Well-Being • Luxembourg` subtitle remain preserved.
  - Legacy `src/app/icon.svg` is replaced by `src/app/icon.jpg` so browser tabs display the official logo.
  - `Dockerfile` standalone runner stage copies `/app/public` so `/images/letzbewell-logo.jpg` returns HTTP `200` on Cloud Run.
- **Priority**: Must

### FR-2: Direct Image Upload, Replace & Remove Across All Existing CMS Page Blocks
- **Description**: Extend CMS block domain types, Zod validation schemas, public section renderers, and `SectionEditorModal` so Editors can attach, replace, or clear optional photos directly on existing page sections without needing to delete or replace sections with an Image Gallery.
- **Acceptance Criteria**:
  - `ImageUploadField` provides a clear **Remove Photo** action (`onClear`) alongside **Choose Photo** / **Replace Photo** when an image is present.
  - **Hero Banner (`hero`)**: Supports optional `imageUrl`, `imageMediaId`, and `imageAlt`. When uploaded, displays the custom hero photo in the right-hand showcase card (with optional `locationBadge` pill below); when cleared/unset, falls back cleanly to the official `BrandHeroLockup` when `showBrandEmblem` is enabled.
  - **Rich Text (`rich_text`)**: Supports optional `imageUrl`, `imageMediaId`, `imageAlt`, and `imageCaption`. Renders cleanly in a responsive split/featured layout when present, or unchanged full-width prose when unset.
  - **Feature Cards (`feature_cards`)**: Each card supports optional `imageUrl`, `imageMediaId`, and `imageAlt`. Renders a crisp rounded top banner image (`aspect-[16/10] object-cover`) when set, or unchanged card layout when unset.
  - **Team Grid (`team_grid`)**: Each team member supports optional `photoUrl` and `photoMediaId`. Renders a crisp cropped profile photo when set, and falls back gracefully to the initials avatar (`CM`, `LM`, `HL`, etc.) when empty or cleared.
  - **CTA Banner (`cta_banner`)**: Supports optional `imageUrl`, `imageMediaId`, and `imageAlt`. Renders an accompanying visual thumbnail alongside the call-to-action when present.
  - **Image Gallery (`image_gallery`)**: Retains existing photo upload/replace and supports clearing/removing photos cleanly.
  - All new image URL fields pass `optionalSafeUrlFieldSchema` (rejecting `javascript:` / unsafe URLs while allowing `/api/media/<uuid>`, `https://`, `http://`, or cleared empty string).
  - All new fields are strictly optional so existing persisted JSON sections in live SQLite continue to validate and render with zero breaking changes.
- **Priority**: Must

### FR-3: Direct Cover Image Upload / Replace / Remove in Project Editor Form
- **Description**: Allow Editors to upload, replace, or remove a project's cover image directly inside the Create/Edit Project modal (in addition to the existing multi-photo Project Gallery modal).
- **Acceptance Criteria**:
  - Create/Edit Project modal displays an `ImageUploadField` for the optional project cover photo (`coverMediaId` / `coverUrl`), disabling **Save Live** while an upload is in flight.
  - Editors can upload a new cover photo, replace an existing one, or click **Remove** (`coverMediaId: null`) to revert to the illustrated SVG `ThemeArtwork` fallback.
- **Priority**: Must

---

## Constraints

- Reuse existing authenticated `/api/media` upload pipeline (raster-only JPG/PNG/WebP ≤ 10 MB, backed by `GcsBlobStore` on Cloud Run and `LocalDiskBlobStore` locally).
- Preserve full backward compatibility with all existing live SQLite records in `gs://letzbewell-lux-data/db/letzbewell.db`.
- Keep all client components strictly free of Node/SQLite server module runtime imports (`import type` only).
