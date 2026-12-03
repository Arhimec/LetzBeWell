---
stage: plan
bolt: 009-customizable-typography
created: 2026-12-03T19:52:00Z
---

## Implementation Plan: Customizable Site-Wide & Per-Section Typography

### Objective

Enable authenticated LetzBeWell Editors to customize font name (from a curated self-hosted library of 8 Google Fonts), font size scale, and font color both **site-wide** (via a new **Fonts & Colors** dialog persisted in SQLite) and **per CMS section** (via a collapsible panel in `SectionEditorModal`), with zero layout shift, strict CSS-injection protection, and 100% backward compatibility with existing live SQLite content.

### Deliverables

- **Pure Typography Domain & CSS Variable Helpers (`src/modules/page-cms/domain/typography.ts`)**:
  - Define curated `FONT_OPTIONS` (`bricolage`, `dm-sans`, `plus-jakarta-sans`, `nunito`, `inter`, `lora`, `merriweather`, `playfair-display`), `FONT_SIZE_OPTIONS` (`sm`, `md`, `lg`, `xl`), and `TYPOGRAPHY_COLOR_SWATCHES` (brand Ink, Muted, Amber Dark, Mint Dark, Coral Dark, Amber Accent, Mint Accent, White).
  - Define `SiteTypographySettings`, `SectionTypography`, `DEFAULT_SITE_TYPOGRAPHY`, strict Zod schemas (`siteTypographySchema`, `sectionTypographySchema` enforcing `/^#[0-9A-Fa-f]{6}$/` hex colors), and CSS custom property builders (`buildSiteTypographyStyle`, `buildSectionTypographyStyle`) — strictly client-safe (no Node/DB imports).

- **SQLite Persistence & API for Site-Wide Typography (`src/db/client.ts`, `src/db/schema/page-cms.ts`, `src/modules/page-cms/application/site-settings-service.ts`, `src/modules/page-cms/infrastructure/drizzle-site-settings-repo.ts`, `src/app/api/site-settings/typography/route.ts`, `src/lib/cms-server.ts`)**:
  - Add `site_settings` table (`key`, `value_json`, `updated_at`) to `INIT_SQL` and Drizzle schema.
  - Implement `SiteSettingsService` (`getTypographySettings`, `updateTypographySettings`, `resetTypographySettings`) wired into `createPageCmsServices()` and `getServerSiteTypography()` in `src/lib/cms-server.ts`.
  - Expose `/api/site-settings/typography`: public `GET`, Editor-authenticated + CSRF-protected `PUT` (save) and `DELETE` (reset to brand defaults).

- **Self-Hosted Font Preloading & Scoped CSS Rules (`src/app/layout.tsx`, `src/app/globals.css`)**:
  - Preload all 8 fonts via `next/font/google` in `RootLayout` and attach their CSS variables (`--font-bricolage`, `--font-dm-sans`, `--font-plus-jakarta`, `--font-nunito`, `--font-inter`, `--font-lora`, `--font-merriweather`, `--font-playfair`) to `<html>`.
  - Inject server-loaded site typography CSS variables (`--font-display`, `--font-sans`, `--color-ink`, `--color-muted`, `--lbw-heading-color`, `--lbw-font-scale`) directly onto `<html>` during SSR so visitors see saved fonts/colors immediately.
  - Add scoped CSS rules in `globals.css` for global base scaling (`html { font-size: calc(16px * var(--lbw-font-scale, 1)); }`, heading color token `--lbw-heading-color`) and `.lbw-section-styled` per-section overrides (`--sec-heading-font`, `--sec-body-font`, `--sec-heading-scale`, `--sec-body-scale`, `--sec-heading-color`, `--sec-text-color`) without breaking buttons or mobile layouts.

- **Site-Wide "Fonts & Colors" Editor UI (`src/components/shell/EditorAuthProvider.tsx`, `src/components/shell/SiteShell.tsx`, `src/components/shell/SiteHeader.tsx`, `src/components/shell/SiteFooter.tsx`, `src/components/shell/SiteTypographyModal.tsx`)**:
  - Store `siteTypography` and `typographyModalOpen` in `EditorAuthProvider`, syncing root CSS variables live on save/reset.
  - Add a **Fonts & Colors** button in the Editor Mode banner (`SiteHeader`, desktop & mobile drawer) and `SiteFooter` Staff Editing controls.
  - Build `SiteTypographyModal` using `ModalDialog` with heading/body font selectors, base size selector, heading/body color swatches + native hex color pickers, live styled preview box, **Save Live**, and **Reset to Defaults**.

- **Per-Section Typography Editing & Rendering (`src/modules/page-cms/domain/entities.ts`, `src/modules/page-cms/application/block-schemas.ts`, `src/components/cms/TypographyControls.tsx`, `src/components/cms/SectionEditorModal.tsx`, `src/components/cms/SectionRenderer.tsx`)**:
  - Add optional `typography?: SectionTypography` to all 6 CMS block interfaces and Zod schemas (100% backward-compatible with existing live SQLite sections).
  - Build reusable `TypographyControls` component (collapsible **Font, Size & Color (Optional)** panel with live preview + **Reset Section Style** button) and render it inside `SectionEditorModal` for every CMS block type.
  - Wrap rendered sections in `SectionRenderer` with `.lbw-section-styled` applying scoped CSS custom properties whenever `content.typography` has overrides.

### Verification Plan

- **Unit & Renderer Tests**:
  - Add unit tests in `tests/unit/typography-domain.test.ts` validating font/size/hex schemas, rejection of CSS-injection strings, and CSS variable output for global & section styles.
  - Extend `tests/unit/ui-shell-and-cms-renderer.test.ts` to verify `SectionRenderer` outputs scoped typography CSS variables when set and omits them when unset.
- **Integration & Security Tests**:
  - Add API integration & auth tests in `tests/integration/site-typography-api.test.ts` verifying `GET` default fallback, `401` on unauthenticated `PUT`/`DELETE`, `400` on invalid font/color, live `PUT` persistence, `DELETE` reset, and per-section `PATCH /api/sections/[id]` typography persistence.
- **Full Quality Gates**:
  - Run `npm run typecheck`, `npm run lint`, `npm run test:coverage`, and `npm run build` with 0 errors.
