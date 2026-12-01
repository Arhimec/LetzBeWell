---
stage: plan
bolt: 007-letzbewell-web-platform-ui
created: 2026-12-01T22:43:30Z
---

## Implementation Plan: LetzBeWell Web Platform UI — Public Engagement & Editor Management Modules

### Objective

Complete all public visitor flows and authenticated Editor management interfaces for Events (with live capacity and guest RSVP), the Program Shop (inquiry-only multi-program basket), the Educational Resources Hub (Articles, downloadable Files, External Links, Pictures lightbox), the Projects Showcase (with multi-photo galleries and illustrated SVG theme covers), the Contact page + Editor inbox, and live Home page spotlights (Featured Active Initiatives & Next Community Event).

### Deliverables

- **Server Auto-Seeding & Shared Helpers (`src/lib/cms-server.ts`, `src/components/ui/DocumentUploadField.tsx`, `src/components/projects/ThemeArtwork.tsx`)**:
  - Extend `src/lib/cms-server.ts` with idempotent first-run loaders for Events, Programs, Resources, and Projects so fresh deployments show all seeded Luxembourg content immediately.
  - Add `DocumentUploadField.tsx` (PDF/DOCX upload via `POST /api/media`, max 20 MB, live upload status) for `file` resources.
  - Add `ThemeArtwork.tsx` preserving the prototype's warm inline SVG theme covers (`amber`, `mint`, `coral`) whenever a Project has no uploaded photos.
- **Events Calendar, Live Capacity & Guest RSVP (`src/app/events/page.tsx`, `src/components/events/EventsPageClient.tsx`)**:
  - Chronological event cards with warm calendar date pill, time range, location, language, price label, and live remaining seat counter (`X of Y spots left`).
  - Category filter pills (`All`, `Kids`, `Adults`, `Workplace`, `Community`) with friendly empty state.
  - Automatic `Full` badge and disabled `Register / RSVP` button when `remainingSeats === 0`.
  - Accessible Guest RSVP `ModalDialog` capping seat count at `min(remainingSeats, 10)`, resetting cleanly when opened for any event, decrementing live seats immediately on `201`, handling `409 Conflict` by refreshing live counts with a clear explanation, and advising visitors to save details if `emailStatus === 'failed'`.
  - Authenticated Editor controls: `+ Add Event`, `Edit`, `Delete` (with `ConfirmDialog`), and `View Registrants` modal showing attendee name, email, seats, timestamp, and email delivery badge (`sent`/`logged`/`failed`).
- **Program Shop & Multi-Program Inquiry Basket (`src/app/programs/page.tsx`, `src/components/programs/ProgramsPageClient.tsx`, `src/components/programs/inquiry-basket.ts`)**:
  - Beneficiary tabs (`Kids`, `Parents & Caregivers`, `Workplaces`, `Community`) synced with optional `?group=` URL parameter from Home pillar cards.
  - Program cards showing summary, details, target audience, outcome, `Add to Inquiry` / `Selected ✓` toggle, and quick `Inquire Now` single-program button — strictly **no** payment or credit card UI.
  - `sessionStorage`-persisted Inquiry Basket (`lbw_program_inquiry_basket_v1`) with sticky bottom/floating summary bar showing selected count, removable chips, and `Send Program Inquiry` button opening the Inquiry `ModalDialog` (handling 0-selection guidance, clearing basket on success, and confirming receipt).
  - Authenticated Editor controls: `+ Add Program`, `Edit`, `Delete` (with `ConfirmDialog`), and `View Inquiries` modal displaying requester details, snapshotted selected program titles, message, and email delivery status.
- **Educational Resources Hub (`src/app/resources/page.tsx`, `src/components/resources/ResourcesPageClient.tsx`)**:
  - Filterable across `All`, `Articles`, `Files`, `Links`, and `Pictures`.
  - **Articles**: Open clean accessible Article Reader `ModalDialog` displaying author, date, and server-sanitized `.cms-prose` HTML.
  - **Files**: Trigger real browser downloads via `downloadUrl` (`/api/media/:id?download=1`) showing real file size and filename.
  - **Links**: Open validated `http(s)` external links safely (`target="_blank" rel="noopener noreferrer"`).
  - **Pictures**: Open clean Picture Lightbox `ModalDialog` displaying full-resolution image, alt text, and summary.
  - Authenticated Editor controls: `+ Add Resource` (type selector for Article with `RichTextEditor`, File with `DocumentUploadField`, Link with URL input, Picture with `ImageUploadField`), `Edit`, and `Delete` (with `ConfirmDialog`).
- **Projects Showcase & Multi-Photo Galleries (`src/app/projects/page.tsx`, `src/components/projects/ProjectsPageClient.tsx`)**:
  - Status filters (`All`, `Present`, `Past`, `Future`) with cover image (or illustrated `ThemeArtwork` SVG fallback when no photos uploaded), beneficiary/location/date metadata, summary, and impact highlight.
  - Clicking a project opens the Project Detail `ModalDialog` with interactive multi-photo gallery switcher, captions, and impact highlight.
  - Authenticated Editor controls: `+ New Project`, `Edit Project`, `Delete Project` (with `ConfirmDialog`), and inside Project Detail: upload/attach new gallery photos (`POST /api/media` + `POST /api/projects/:id/photos`), `Set as Cover` (`PATCH /api/projects/:id`), and `Remove Photo` (with `ConfirmDialog` + automatic cover fallback).
- **Contact Page & Editor Messages Inbox (`src/app/contact/page.tsx`, `src/components/contact/ContactPageClient.tsx`)**:
  - Warm accessible Contact form (`Full Name`, `Email`, `Topic`, `Message` with 5,000-char counter) submitting to `POST /api/contact`, showing confirmation card with `Send Another Message` reset, and graceful `emailStatus: 'failed'` reassurance.
  - Authenticated Editor control: `View Contact Inbox` modal (`GET /api/contact`) listing received messages newest-first with sender, reply-to email link, topic, message body, and email delivery badge.
- **Home Page Live Spotlights (`src/app/page.tsx`, `src/components/home/HomeSpotlights.tsx`)**:
  - Below the editable Home CMS sections, render two live data-backed editorial spotlights: **"Featured Active Initiatives"** (`featured=true` top 2 `present` projects) and **"Next Community Event"** (next upcoming open event with live spots remaining and direct CTA to `/events`).

### Dependencies

- `003-events-and-programs`: `/api/events`, `/api/events/[id]`, `/api/events/[id]/rsvp`, `/api/events/[id]/registrations`.
- `004-events-and-programs`: `/api/programs`, `/api/programs/[id]`, `/api/program-inquiries`, `/api/contact`.
- `005-resources-and-showcase`: `/api/resources`, `/api/resources/[id]`, `/api/projects`, `/api/projects/[id]`, `/api/projects/[id]/photos`, `/api/projects/[id]/photos/[photoId]`.
- `006-letzbewell-web-platform-ui`: `ModalDialog`, `ConfirmDialog`, `ToastProvider`, `ImageUploadField`, `RichTextEditor`, `EditorAuthProvider`, `apiRequest`, and compiled Tailwind CSS v4 tokens.

### Technical Approach

1. **Server-Loaded Initial Data + Interactive Client Modules**: Every feature route (`/events`, `/programs`, `/resources`, `/projects`, `/contact`, and `/` spotlights) fetches fresh initial data on the server (`force-dynamic`) for instant LCP and SEO, then hands off to a modular `'use client'` component that performs live filters, modal flows, and Editor CRUD mutations via `apiRequest` with `401` session-expiry handling.
2. **Pure Testable Helpers**: Extract client-side pure logic (`formatFileSize`, `formatEventDateParts`, `inquiry-basket.ts` `sessionStorage` helpers, `ThemeArtwork` SVG generator) into small standalone modules so Stage 3 unit and integration tests achieve crisp coverage without brittle mocks.
3. **Zero Unescaped Dynamic Rendering**: All user-entered strings (including titles with quotes like `O'Connor's Guide`) render via React text nodes; only server-sanitized `articleHtml` uses `dangerouslySetInnerHTML`.

### Acceptance Criteria

- [ ] `/events` filters by category, shows live `X of Y spots left`, renders `Full` + disabled RSVP at 0 seats, resets RSVP forms cleanly, handles `409 Conflict` and `emailStatus: 'failed'` gracefully, and gives Editors Event CRUD + Registrants viewer
- [ ] `/programs` segments by all 4 beneficiary groups (respecting `?group=`), persists multi-program inquiry basket in `sessionStorage`, submits inquiries cleanly with zero payment UI, and gives Editors Program CRUD + Inquiries inbox
- [ ] `/resources` supports all 4 formats (sanitized Article reader, real File downloads, safe External Links, Picture lightbox) and Editor CRUD with file/image uploads and delete confirmations
- [ ] `/projects` filters `Present`/`Past`/`Future`, falls back to warm illustrated SVG theme covers when no photos exist, opens multi-photo gallery detail modal, and gives Editors Project CRUD + photo upload/cover/remove
- [ ] `/contact` persists messages, shows confirmation with `Send Another Message` reset, and gives Editors a Contact Messages Inbox
- [ ] Home `/` renders live "Featured Active Initiatives" and "Next Community Event" spotlights backed by real database queries
