---
stage: plan
bolt: 006-letzbewell-web-platform-ui
created: 2026-12-01T22:25:00Z
---

## Implementation Plan: LetzBeWell Web Platform UI — Core Shell & Inline Visual CMS

### Objective

Deliver LetzBeWell's production frontend foundation preserving the *"Warm Radiant Optimism"* visual identity, real Next.js App Router URL navigation, responsive desktop/mobile chrome, accessible modal dialogs, working header & footer Editor authentication, a dynamic 6-block CMS page renderer, a plain-language Page Manager, and an effortless inline visual section editor allowing non-technical staff to add, edit, reorder, or delete any page or section live in ≤ 3 minutes.

### Deliverables

- **Design System & Brand Tokens (`src/app/globals.css`, `src/app/layout.tsx`, `src/components/brand/LetzBeWellLogo.tsx`)**:
  - Compiled Tailwind CSS v4 `@theme` tokens preserving the exact warm palette (`#F5F3EE` canvas, `#EBE8E0` surface, `#FAF9F6` surfaceLight, `#26221C` ink, `#6E6960` muted, `#9F998F` neutralTone; Amber `#EBAF06` / `#FDF6E2` / `#4B3602`, Mint `#37BC94` / `#E8F8F3` / `#114233`, Coral `#E98282` / `#FDF0F0` / `#541E1E`), pill buttons, tri-color accent dividers, and zero horizontal overflow down to `320px`.
  - Self-hosted Google Fonts via `next/font/google` (`Bricolage_Grotesque` for headings, `DM_Sans` for body) with `display: 'swap'`.
  - Reusable inline SVG **Heart-Sun-Leaf** emblem and 3-tone wordmark (`Letz` mint, `Be` amber, `Well` dark) in both compact header/footer lockup and full Hero lockup variants.
- **Accessible Modal, Toast & Confirm Primitives (`src/components/ui/`)**:
  - `ModalDialog.tsx` built on the native `<dialog>` element opened via `showModal()` (top-layer stacking, built-in modal accessibility semantics, `Esc`/back-gesture dismissal, focus containment & return to invoker, `closedby="any"` + pointer-position fallback for Safari, `overscroll-behavior: contain` scroll containment on `dialog:modal` and `dialog::backdrop`, mobile bottom-sheet styling with safe-area padding).
  - `ConfirmDialog.tsx` for explicit confirmation on every destructive action (auto-focusing the safe **Cancel** button).
  - `ToastProvider.tsx` (`aria-live="polite"`) for non-blocking live-publish and error feedback.
- **Editor Auth Context & Adaptive Site Shell (`src/components/shell/`)**:
  - `EditorAuthProvider.tsx` hydrating session state from `GET /api/auth/session` (or server-passed initial session), handling `POST /api/auth/login` and `POST /api/auth/logout`, and keeping header & footer controls synchronized (fixing the prototype's broken footer logout).
  - `EditorLoginModal.tsx` with proper `<form>`, `<label>`, `autocomplete="username"`, `autocomplete="current-password"`, Show Password toggle, zero hardcoded credentials, and clear `Editor` branding (never `Admin`).
  - `SiteShell.tsx`, `SiteHeader.tsx`, `SiteFooter.tsx`:
    - Desktop sticky frosted header with centered pill navigation bar (`Home`, `About`, `Team`, `Projects`, `Resources`, `Programs`, `Events`, `Contact` + any custom visible CMS pages from `GET /api/pages/nav`), right-side Editor status/login button, and Editor quick bar (`Manage Pages`, `Sign Out`) when authenticated.
    - Mobile adaptive chrome (`< 768px`): horizontal quick-swipe pill strip, toggleable full navigation drawer (auto-closing on viewport expansion to desktop), and fixed bottom thumb bar with `≥ 44px` touch targets.
    - Warm editorial footer with working Editor Sign In / Sign Out button.
- **Real App Router Pages & Dynamic CMS Renderer (`src/app/` & `src/components/cms/`)**:
  - Automatic first-run idempotent page seeding helper (`ensureCmsSeeded()` in server loader) so fresh deployments render Home, About, and Team immediately out of the box.
  - Real URL routes: `/` (Home), `/about`, `/team`, `/[slug]` (any custom CMS page), and friendly `/not-found.tsx` (`404`). Also clean placeholder routes for `/events`, `/programs`, `/resources`, `/projects`, `/contact` wired into nav (to be fully populated in Bolt `007`).
  - `PageView.tsx` + 6 warm block renderers (`HeroBlock`, `RichTextBlock`, `FeatureCardsBlock`, `ImageGalleryBlock`, `CtaBannerBlock`, `TeamGridBlock`) faithfully reproducing LetzBeWell's editorial card aesthetic (with Hanna Lindqvist `HL` initials and sanitized HTML rendering).
- **Page Manager (`src/components/cms/PageManagerModal.tsx`)**:
  - Plain-language UI ("Page Name", "Web Address", "Show in Top Menu") to create new pages (with live slug preview and inline duplicate-slug validation), rename/update nav visibility, reorder nav pages, and delete non-system pages with explicit `ConfirmDialog` (protecting Home with an explanatory tooltip).
- **Inline Visual Section Editor (`src/components/cms/`)**:
  - When signed in as an Editor, every section displays an unobtrusive floating/top action bar (`Edit`, `Move Up`, `Move Down`, `Delete` — with top `Move Up` and bottom `Move Down` disabled cleanly), plus `+ Add Section` buttons between sections and at the bottom (and a prominent `+ Add First Section` CTA on empty custom pages). Zero editing chrome rendered when signed out!
  - `AddSectionPickerModal.tsx` with visual cards for all 6 block types (`Hero Banner`, `Text Section`, `Feature Cards`, `Photo Gallery`, `Call-to-Action`, `Team Grid`).
  - `SectionEditorModal.tsx` with plain-language form fields per block type, a simple formatting toolbar (`RichTextEditor.tsx`: Bold, Italic, Heading, Bullet List, Link — no raw HTML required), and live image uploads (`ImageUploadField.tsx` calling `POST /api/media` with instant thumbnail preview and disabling Save while upload is in progress).

### Dependencies

- `001-auth-and-media`: `GET /api/auth/session`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/media`, `GET /api/media/[id]`.
- `002-page-cms`: `GET /api/pages/nav`, `GET/POST /api/pages`, `GET/PATCH/DELETE /api/pages/[slugOrId]`, `POST /api/pages/[slugOrId]/sections`, `POST /api/pages/[slugOrId]/sections/reorder`, `PATCH/DELETE /api/sections/[id]`, and shared block types/sanitizer.
- `next/font/google`: Self-hosted `Bricolage Grotesque` & `DM Sans` fonts.

### Technical Approach

1. **Server-First Data Loading + Live Client Mutations**: Server Components load initial page data, navigation links, and current Editor session directly from our backend services (zero client waterfall on first paint for fast mobile LCP < 2.0s), then hydrate an interactive client wrapper (`CmsPageClient`) that updates state live on every CMS mutation (`router.refresh()` + instant optimistic/confirmed state update) so Editors see changes immediately without full reloads.
2. **Modular Component Organization**:
   - `src/components/brand/` — SVG emblem & wordmark
   - `src/components/ui/` — `ModalDialog`, `ConfirmDialog`, `ToastProvider`, `ImageUploadField`, `RichTextEditor`
   - `src/components/shell/` — `EditorAuthProvider`, `EditorLoginModal`, `SiteShell`, `SiteHeader`, `SiteFooter`
   - `src/components/cms/` — `SectionRenderer`, `blocks/*`, `CmsPageClient`, `PageManagerModal`, `AddSectionPickerModal`, `SectionEditorModal`
3. **Client API Utility (`src/lib/api-client.ts`)**: Thin typed `fetch` wrapper that sends same-origin cookies, parses standardized `{ error: { code, message } }` responses, and surfaces session expiration (`401`) gracefully with a re-login prompt without discarding visible page content.
4. **Testing Strategy (Stage 3)**: Add unit/component tests for block rendering, slug preview/form logic, modal accessibility semantics, and end-to-end Editor CMS flows (login → create page → add/edit/reorder/delete section → delete page → logout) alongside CSS bundle size and production build verification.

### Acceptance Criteria

- [ ] Compiled Tailwind CSS (< 100 KB gzipped, zero runtime CDN script) renders the exact *"Warm Radiant Optimism"* palette, `Bricolage Grotesque` + `DM Sans` fonts, and Heart-Sun-Leaf SVG emblem
- [ ] Real URL routing works for `/`, `/about`, `/team`, custom `/[slug]` pages, and friendly `404` for unknown slugs
- [ ] Mobile viewport (`320px`–`767px`) has zero horizontal overflow, ≥ 44px touch targets, swipe strip, auto-closing drawer, bottom thumb bar, and bottom-sheet modal dialogs
- [ ] All modal dialogs use native `<dialog>` `showModal()` with accessible labeling, `Esc` dismissal, click-outside light-dismiss fallback, focus return, and `overscroll-behavior: contain` scroll containment
- [ ] Header and footer Editor login/logout reflect real session state and log out reliably with zero hardcoded credentials
- [ ] Non-technical Editors can create/rename/nav-toggle/delete pages via plain-language Page Manager and add/edit/reorder/delete all 6 section block types live with rich-text toolbar, image upload preview, and delete confirmation dialogs
- [ ] Zero editing buttons or toolbars appear when signed out
