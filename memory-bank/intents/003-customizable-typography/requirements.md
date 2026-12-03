---
intent: 003-customizable-typography
phase: inception
status: complete
created: 2026-12-03T19:52:00.000Z
updated: 2026-12-03T19:52:00.000Z
---

# Requirements: Customizable Site-Wide & Per-Section Typography

## Intent Overview

Empower authenticated LetzBeWell Editors to customize **font family (name)**, **font size**, and **font color** both **site-wide** (global defaults across all pages) and **per CMS section** (fine-grained overrides on any Hero, Rich Text, Feature Cards, Image Gallery, CTA Banner, or Team Grid block), while keeping fonts fast, privacy-friendly (self-hosted via `next/font/google`), mobile-responsive, and 100% XSS/CSS-injection safe.

## Business Goals

| Goal | Success Metric | Priority |
|------|----------------|----------|
| Effortless brand & visual customization | Authenticated Editors can change global or per-section font name, size, and color and publish live in ≤ 30 seconds | Must |
| Privacy & performance preservation | 100% of selectable fonts are self-hosted via `next/font/google` (zero third-party browser font requests, zero layout shift) | Must |
| Zero regression on live content | 100% of existing SQLite pages/sections without typography metadata render identically to brand defaults | Must |

---

## Functional Requirements

### FR-1: Curated Self-Hosted Font Library & Strict Typography Validation
- **Description**: Provide a curated set of 8 self-hosted Google Fonts (*Bricolage Grotesque*, *DM Sans*, *Plus Jakarta Sans*, *Nunito*, *Inter*, *Lora*, *Merriweather*, *Playfair Display*), responsive font-size scales (`sm`, `md`, `lg`, `xl`), and validated hex colors (`#RRGGBB`) with brand palette presets.
- **Acceptance Criteria**:
  - All 8 font families are preloaded via `next/font/google` in `src/app/layout.tsx` and mapped to CSS custom properties.
  - All typography values are strictly validated by Zod (`fontId` allowlist, `size` allowlist, strict `/^#[0-9A-Fa-f]{6}$/` hex color regex) to prevent CSS injection.
- **Priority**: Must

### FR-2: Site-Wide Typography Settings (Global Defaults + Reset)
- **Description**: Persist global typography preferences (Heading Font, Body Font, Text Size Scale, Heading Color, Body Text Color) in SQLite (`site_settings` table) and expose an Editor **"Fonts & Colors"** modal accessible from the Editor bar and footer.
- **Acceptance Criteria**:
  - `GET /api/site-settings/typography` returns active settings (falling back cleanly to brand defaults when unconfigured).
  - `PUT /api/site-settings/typography` (authenticated Editor + CSRF-protected) persists updated settings and publishes them immediately across the site via root CSS variables.
  - `DELETE /api/site-settings/typography` (authenticated Editor + CSRF-protected) resets global typography back to LetzBeWell brand defaults.
  - Root server layout injects saved CSS variables on `<html>` during SSR so visitors see chosen fonts/colors immediately with zero flash.
- **Priority**: Must

### FR-3: Per-Section Typography Overrides Across All CMS Blocks
- **Description**: Allow Editors to optionally override Heading Font, Body Font, Heading Size, Body Size, Heading Color, and Body Text Color inside `SectionEditorModal` for any CMS block (`hero`, `rich_text`, `feature_cards`, `image_gallery`, `cta_banner`, `team_grid`).
- **Acceptance Criteria**:
  - Every CMS block schema accepts an optional `typography` object; existing persisted sections without `typography` remain 100% valid.
  - `SectionEditorModal` includes a clean collapsible **Font, Size & Color (Optional)** panel with live preview and one-click **Reset Section Style** action.
  - `SectionRenderer` applies section-level typography overrides cleanly using scoped CSS custom properties without breaking mobile layouts or button contrast.
- **Priority**: Must
