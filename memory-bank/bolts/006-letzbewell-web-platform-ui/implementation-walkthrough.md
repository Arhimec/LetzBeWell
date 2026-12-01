---
stage: implement
bolt: 006-letzbewell-web-platform-ui
created: 2026-12-01T22:36:00Z
---

## Implementation Walkthrough: LetzBeWell Web Platform UI — Core Shell & Inline Visual CMS

### Summary

Built LetzBeWell's production frontend foundation preserving the "Warm Radiant Optimism" visual identity with compiled Tailwind CSS v4 tokens, self-hosted Google Fonts, real Next.js App Router URL routing, adaptive desktop and mobile navigation chrome, native top-layer modal dialogs, synchronized header and footer Editor authentication, a 6-block dynamic CMS page renderer, a plain-language Page Manager, and an inline visual section editor for non-technical staff.

### Structure Overview

The frontend follows a clean separation between server-rendered route entry points and modular client UI layers: brand assets live in `src/components/brand/`, reusable accessible primitives in `src/components/ui/`, navigation and session state in `src/components/shell/`, and dynamic CMS rendering plus inline editing tools in `src/components/cms/`. Server loaders in `src/lib/cms-server.ts` resolve initial session state, live navigation links, and auto-seeded CMS pages directly on the server so first paint avoids client waterfalls while inline Editor actions publish live through typed API calls in `src/lib/api-client.ts`.

### Completed Work

- [x] `src/app/globals.css` - Compiled Tailwind CSS v4 warm palette tokens, button system, editorial prose rules, and native modal scroll containment styles
- [x] `src/app/icon.svg` - Inline SVG Heart-Sun-Leaf favicon matching the LetzBeWell brand emblem
- [x] `src/app/layout.tsx` - Root layout loading Bricolage Grotesque and DM Sans via Next.js font optimization and hydrating the site shell with server-side session and navigation data
- [x] `src/app/page.tsx` - Dynamic Home route backed by the CMS home page
- [x] `src/app/[slug]/page.tsx` - Dynamic CMS route rendering About, Team, and any Editor-created custom page with per-page metadata and 404 fallback
- [x] `src/app/not-found.tsx` - Warm branded 404 page with recovery navigation links
- [x] `src/app/events/page.tsx` - Placeholder route for Events calendar module (completed in Bolt 007)
- [x] `src/app/programs/page.tsx` - Placeholder route for Program Shop module (completed in Bolt 007)
- [x] `src/app/resources/page.tsx` - Placeholder route for Resources Hub module (completed in Bolt 007)
- [x] `src/app/projects/page.tsx` - Placeholder route for Projects Showcase module (completed in Bolt 007)
- [x] `src/app/contact/page.tsx` - Placeholder route for Contact module (completed in Bolt 007)
- [x] `src/lib/api-client.ts` - Typed same-origin fetch helper surfacing structured API errors and session expiration
- [x] `src/lib/cms-server.ts` - Server-side session resolver, navigation loader, and idempotent first-run core page seeding
- [x] `src/components/brand/LetzBeWellLogo.tsx` - Reusable Heart-Sun-Leaf emblem, compact header/footer wordmark, and full Hero lockup SVG components
- [x] `src/components/ui/ModalDialog.tsx` - Accessible native dialog modal and mobile bottom-sheet wrapper with light-dismiss fallback and scroll containment
- [x] `src/components/ui/ConfirmDialog.tsx` - Explicit confirmation modal for all destructive delete actions with safe-action initial focus
- [x] `src/components/ui/ToastProvider.tsx` - Accessible polite live-region toast notification system
- [x] `src/components/ui/ImageUploadField.tsx` - Direct VPS media uploader with instant thumbnail preview and in-flight upload state reporting
- [x] `src/components/ui/RichTextEditor.tsx` - Non-technical visual text formatting toolbar (Bold, Italic, Heading, Paragraph, Bullet List, Link) requiring zero raw HTML
- [x] `src/components/shell/navigation.ts` - Navigation builder merging CMS-managed visible pages with dedicated interactive routes
- [x] `src/components/shell/EditorAuthProvider.tsx` - Client Editor session context keeping header, footer, Page Manager, and inline CMS toolbars synchronized
- [x] `src/components/shell/EditorLoginModal.tsx` - Autofill-friendly Editor sign-in dialog with Show Password toggle and zero hardcoded credentials
- [x] `src/components/shell/SiteHeader.tsx` - Sticky frosted header with desktop centered pill nav, live Editor mode bar, mobile swipe strip, auto-closing drawer, and bottom thumb bar
- [x] `src/components/shell/SiteFooter.tsx` - Editorial footer with working Editor Sign In, Manage Pages, and Log Out controls
- [x] `src/components/shell/SiteShell.tsx` - Top-level shell composing providers, header, main container, footer, login modal, and Page Manager
- [x] `src/components/cms/tone-styles.ts` - Centralized warm accent tone class mappings for amber, mint, coral, and neutral blocks
- [x] `src/components/cms/block-defaults.ts` - Visual block catalog metadata, starter content factories, and team initials helper
- [x] `src/components/cms/SectionRenderer.tsx` - Responsive renderers for all 6 typed CMS blocks (Hero, Rich Text, Feature Cards, Image Gallery, CTA Banner, Team Grid)
- [x] `src/components/cms/PageManagerModal.tsx` - Plain-language Page Manager for creating, renaming, nav-toggling, and deleting pages with live slug preview and confirmation
- [x] `src/components/cms/AddSectionPickerModal.tsx` - Visual card picker allowing Editors to insert any of the 6 section block types
- [x] `src/components/cms/SectionEditorModal.tsx` - Tailored plain-language editing forms per block type with rich-text toolbar and live image uploads
- [x] `src/components/cms/CmsPageClient.tsx` - Live CMS page container displaying unobtrusive inline section controls only when authenticated as an Editor

### Key Decisions

- **Native Top-Layer Modal Dialogs**: Built modals on the native HTML dialog element opened as modal to gain built-in accessibility semantics, focus containment, Escape and mobile back-gesture dismissal, and pure CSS scroll containment without locking document body overflow (guided by Modern Web Guidance).
- **Direct Domain Import for Client Slug Preview**: Imported the pure slug helper directly from its domain file rather than the server module barrel so client bundles remain completely free of SQLite and Node filesystem dependencies.
- **Zero-Chrome Public Rendering**: Conditionally excluded all inline Editor bars, insertion dividers, and modals when unauthenticated so public visitors receive clean semantic HTML with minimal client weight.

### Deviations from Plan

None.

### Dependencies Added

- None (all UI features built using existing Next.js 15, React 19, and Tailwind CSS v4 dependencies).

### Developer Notes

- Interactive routes for Events, Programs, Resources, Projects, and Contact currently render warm placeholder views wired into top navigation and will be replaced with full public + Editor experiences in Bolt `007-letzbewell-web-platform-ui`.
