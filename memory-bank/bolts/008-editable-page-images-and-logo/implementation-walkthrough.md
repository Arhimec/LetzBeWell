---
stage: implement
bolt: 008-editable-page-images-and-logo
created: 2026-12-03T18:47:30Z
---

## Implementation Walkthrough: Editable Page Images & Official Brand Logo

### Summary

Replaced the prototype inline SVG emblem and favicon with LetzBeWell's official circular logo artwork, ensured Cloud Run standalone builds serve static assets from `public/`, added a reusable image removal action to the upload control, and enabled direct photo upload, replacement, and removal across all existing CMS section block types and the Create/Edit Project modal while keeping full backward compatibility with live SQLite records.

### Files Created & Modified

- ✅ `public/images/letzbewell-logo.jpg`: Added LetzBeWell's official circular logo artwork as a public static asset.
- ✅ `src/app/icon.jpg`: Replaced legacy `src/app/icon.svg` with the official LetzBeWell logo for browser tab icons.
- ✅ `Dockerfile`: Added `public` directory copy to the standalone production runner stage so `/images/letzbewell-logo.jpg` is served on Cloud Run.
- ✅ `src/components/brand/LetzBeWellLogo.tsx`: Updated brand emblem, header/footer lockup, and hero lockup to render the official circular logo image alongside the 3-tone LetzBeWell wordmark and Luxembourg subtitle, preserving backward-compatible exports.
- ✅ `src/app/not-found.tsx`: Updated 404 emblem container to circular framing matching the official logo.
- ✅ `src/components/ui/ImageUploadField.tsx`: Added optional clear/remove photo callback and accessible Remove button beside the uploaded image preview.
- ✅ `src/modules/page-cms/domain/entities.ts`: Added optional image metadata fields to Hero, Rich Text, Feature Card, CTA Banner, and Team Member block types.
- ✅ `src/modules/page-cms/application/block-schemas.ts`: Added optional safe-URL and UUID validation rules for all new block image fields, allowing empty strings to clear cleanly and rejecting unsafe URL schemes.
- ✅ `src/components/cms/SectionRenderer.tsx`: Added responsive image rendering across Hero, Rich Text, Feature Cards, CTA Banner, and Team Grid blocks with graceful fallbacks to the official logo card, initials avatars, or text-only layouts when photos are unset.
- ✅ `src/components/cms/SectionEditorModal.tsx`: Wired photo upload, replacement, removal, alt text, and caption controls into Hero, Rich Text, Feature Cards, CTA Banner, Team Grid, and Image Gallery section forms with upload-in-progress save guards.
- ✅ `src/components/projects/ProjectsPageClient.tsx`: Added direct cover photo upload, replacement, and removal controls inside the Create/Edit Project modal with upload-in-progress save guard.

### Notes

- All newly added CMS image fields are strictly optional, ensuring existing live Cloud Run SQLite sections validate and render without data migration.
- All photo uploads continue using the authenticated media endpoint backed by Google Cloud Storage on Cloud Run and local disk storage in development.
