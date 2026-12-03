---
stage: plan
bolt: 008-editable-page-images-and-logo
created: 2026-12-03T18:40:00Z
---

## Implementation Plan: Editable Page Images & Official Brand Logo

### Objective

Integrate LetzBeWell's official circular logo artwork across the application (header, footer, hero brand card, 404 page, favicon, and Cloud Run Docker build) and make images directly editable (upload, replace, remove) across all existing CMS section block types and the Project editor modal, while preserving 100% backward compatibility with live SQLite content.

### Deliverables

- **Official Brand Logo & Static Asset Delivery (`public/images/letzbewell-logo.jpg`, `src/app/icon.jpg`, `Dockerfile`, `src/components/brand/LetzBeWellLogo.tsx`, `src/app/not-found.tsx`)**:
  - Copy the provided official logo image into `public/images/letzbewell-logo.jpg` and `src/app/icon.jpg`, and remove the legacy `src/app/icon.svg`.
  - Add `COPY --from=builder --chown=node:node /app/public ./public` to the `runner` stage of `Dockerfile` so Next.js standalone serves `/images/letzbewell-logo.jpg` on Cloud Run.
  - Update `LetzBeWellLogo.tsx`: render `/images/letzbewell-logo.jpg` cleanly inside a crisp circular frame (`rounded-full object-cover`) in `HeartSunLeafEmblem` (kept exported for backward compatibility alongside an alias `LetzBeWellEmblem`), `BrandHeaderLogo`, and `BrandHeroLockup`, preserving the 3-tone wordmark (`Letz` `#37BC94`, `Be` `#EBAF06`, `Well` `#241F1A`) and `Education & Well-Being • Luxembourg` subtitle.
  - Update `src/app/not-found.tsx` container framing (`rounded-full overflow-hidden`) so the circular official logo looks balanced on the 404 screen.

- **Reusable Image Clear Action (`src/components/ui/ImageUploadField.tsx`)**:
  - Add optional `onClear?: () => void` prop to `ImageUploadFieldProps`.
  - When `valueUrl` is set and `onClear` is provided, render an accessible **Remove** button (`min-h-[36px]`, disabled while uploading) beside the thumbnail preview so Editors can revert any optional image back to default/empty state.

- **Backward-Compatible CMS Block Entities & Validation (`src/modules/page-cms/domain/entities.ts`, `src/modules/page-cms/application/block-schemas.ts`)**:
  - Extend block interfaces with strictly optional fields:
    - `HeroBlockContent`: `imageUrl?: string`, `imageMediaId?: string`, `imageAlt?: string`
    - `RichTextBlockContent`: `imageUrl?: string`, `imageMediaId?: string`, `imageAlt?: string`, `imageCaption?: string`
    - `FeatureCardItem`: `imageUrl?: string`, `imageMediaId?: string`, `imageAlt?: string`
    - `CtaBannerBlockContent`: `imageUrl?: string`, `imageMediaId?: string`, `imageAlt?: string`
    - `TeamMemberItem`: `photoUrl?: string`, `photoMediaId?: string`
  - Add corresponding optional Zod schema rules using `optionalSafeUrlFieldSchema` (accepting `/api/media/<uuid>`, `https://`, `http://`, or empty string → `undefined`, and rejecting unsafe schemes like `javascript:`) and optional UUID validation (allowing empty string → `undefined` when cleared).

- **Responsive Image Rendering in Existing Pages (`src/components/cms/SectionRenderer.tsx`)**:
  - **Hero (`HeroBlockView`)**: Show the right-hand showcase card whenever `content.imageUrl || content.showBrandEmblem || content.stats.length > 0`. If `content.imageUrl` is set, display the custom uploaded hero photo (`rounded-2xl aspect-[4/3] object-cover`) with optional `locationBadge` pill below; otherwise fall back to `BrandHeroLockup` when `content.showBrandEmblem` is enabled.
  - **Rich Text (`RichTextBlockView`)**: When `content.imageUrl` is set, render a balanced responsive 2-column layout (copy + framed `figure` image with optional `imageCaption`); when unset, preserve the clean full-width text layout.
  - **Feature Cards (`FeatureCardsBlockView`)**: When `card.imageUrl` is set, render a crisp rounded banner image (`aspect-[16/10] object-cover`) at the top of the card; when unset, preserve existing card spacing.
  - **CTA Banner (`CtaBannerBlockView`)**: When `content.imageUrl` is set, display a rounded companion photo alongside the banner copy and CTA button.
  - **Team Grid (`TeamGridBlockView`)**: For both featured and regular team cards, render a crisp cropped portrait (`object-cover`) when `member.photoUrl` is set, falling back cleanly to the initials badge (`CM`, `LM`, `HL`, etc.) when empty.

- **Inline Photo Editing Across All Section Forms (`src/components/cms/SectionEditorModal.tsx`)**:
  - Pass `onUploadingChange` and `onSessionExpired` to all 6 block sub-forms (`HeroFormFields`, `RichTextFormFields`, `FeatureCardsFormFields`, `ImageGalleryFormFields`, `CtaBannerFormFields`, `TeamGridFormFields`) so **Save Live** stays safely disabled while any photo upload is in progress.
  - Add `ImageUploadField` (with `onClear`) + optional alt text / caption inputs to Hero, Rich Text, each Feature Card, CTA Banner, and each Team Member, plus `onClear` support on Image Gallery items.

- **Direct Cover Photo Editing on Projects (`src/components/projects/ProjectsPageClient.tsx`)**:
  - Extend `ProjectFormState` with `coverMediaId: string | null` and `coverUrl: string` (populated from `proj.coverMediaId` / `proj.coverUrl` in `openEditProject`).
  - Add `ImageUploadField` with `onClear` (`coverMediaId: null, coverUrl: ''`) and upload-in-progress guard (`coverUploading`) inside the Create/Edit Project modal, sending `coverMediaId` to `POST /api/projects` and `PATCH /api/projects/[id]`.

### Verification Plan

- **Unit & Renderer Tests**:
  - Update `tests/unit/ui-shell-and-cms-renderer.test.ts` to assert official logo rendering (`/images/letzbewell-logo.jpg`, wordmark, subtitle) in `BrandHeaderLogo` and `BrandHeroLockup`, plus rendering of custom photos and fallbacks across `hero`, `rich_text`, `feature_cards`, `cta_banner`, and `team_grid`.
  - Add schema validation tests in `tests/unit/page-cms-domain.test.ts` verifying backward compatibility (legacy blocks without image fields), valid `/api/media/<uuid>` image fields, cleared empty strings, and rejection of unsafe `javascript:` image URLs.
- **Full Quality Gates**:
  - Run `npm run typecheck`, `npm run lint`, `npm run build`, and `npm run test:coverage` with 0 errors and all tests green.
  - Verify `Dockerfile` copies `public/` cleanly before syncing to GitHub and redeploying Cloud Run.
