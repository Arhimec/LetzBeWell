---
stage: implement
bolt: 009-customizable-typography
created: 2026-12-03T19:56:00Z
---

## Implementation Walkthrough: Customizable Site-Wide & Per-Section Typography

### Summary

Implemented self-hosted, XSS-safe font family, font size, and color customization both site-wide (persisted in SQLite and applied via server-rendered root CSS custom properties) and per individual CMS section across all 6 block types, preserving 100% backward compatibility with live SQLite pages.

### Files Created & Modified

- ✅ `src/modules/page-cms/domain/typography.ts`: Added client-safe curated 8-font registry, size scale presets, brand color swatches, strict Zod allowlist and hex-color validation, and CSS variable builders for site-wide and per-section typography.
- ✅ `src/db/client.ts` & `src/db/schema/page-cms.ts`: Added `site_settings` table for persisting site-wide appearance settings in SQLite (auto-replicated by Litestream).
- ✅ `src/modules/page-cms/infrastructure/drizzle-site-settings-repo.ts` & `src/modules/page-cms/application/site-settings-service.ts`: Added repository and service for reading, updating, and resetting site typography with default fallback.
- ✅ `src/modules/page-cms/domain/entities.ts`, `src/modules/page-cms/application/block-schemas.ts`, & `src/modules/page-cms/index.ts`: Added strictly optional `typography` field across all 6 CMS block types and wired `SiteSettingsService` into `createPageCmsServices()`.
- ✅ `src/lib/cms-server.ts` & `src/app/api/site-settings/typography/route.ts`: Added server typography loader and public GET + authenticated/CSRF-protected PUT & DELETE typography settings API.
- ✅ `src/app/layout.tsx` & `src/app/globals.css`: Preloaded 8 self-hosted Google Fonts via `next/font/google`, injected active site typography CSS variables during SSR onto `<html>`, and added scoped CSS rules for global heading color/scale and per-section `.lbw-section-styled` overrides.
- ✅ `src/components/shell/EditorAuthProvider.tsx`, `src/components/shell/SiteShell.tsx`, `src/components/shell/SiteHeader.tsx`, `src/components/shell/SiteFooter.tsx`, & `src/components/shell/SiteTypographyModal.tsx`: Added live-previewed **Fonts & Colors** modal in the Editor toolbar and footer with immediate DOM updates and one-click brand reset.
- ✅ `src/components/cms/TypographyControls.tsx`, `src/components/cms/SectionEditorModal.tsx`, & `src/components/cms/SectionRenderer.tsx`: Added collapsible per-section **Font, Size & Color (Optional)** panel to all 6 section editors and scoped rendering wrapper in `SectionRenderer`.
