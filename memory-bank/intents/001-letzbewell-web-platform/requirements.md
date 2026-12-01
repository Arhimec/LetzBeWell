---
intent: 001-letzbewell-web-platform
phase: inception
status: inception-complete
created: 2026-12-01T19:11:22Z
updated: 2026-12-01T19:38:24Z
---

# Requirements: LetzBeWell Web Platform

## Intent Overview

Refactor the single-file LetzBeWell HTML prototype into a production-ready, self-hosted web application for LetzBeWell a.s.b.l. (Luxembourg). The application empowers authenticated **Editors** (single role, no separate website administrator) to directly add, edit, reorder, and delete modular page sections or entire pages with immediate live publishing (no draft workflow).

For public visitors—kids, parents/caregivers, community members, and companies—the platform delivers:
- Event discovery, real-time seat capacity tracking, and guest event registration with automated confirmation emails
- A program catalog with an inquiry-only shopping/request experience across beneficiary groups
- An educational knowledge hub with articles, downloadable files, curated external links, and picture galleries
- A projects showcase and contact portal preserving the *"Warm Radiant Optimism"* visual identity

## Business Goals

| Goal | Success Metric | Priority |
|------|----------------|----------|
| Effortless self-service content editing | Non-technical editors can add, edit, or delete a page section or entire page in ≤ 3 minutes without developer/admin help | Must |
| Reliable event discovery & registration | 100% of event registrations enforce real-time seat capacity (zero overbooking) and trigger automated confirmation emails | Must |
| Program shopping via inquiry | Visitors can browse programs by beneficiary group and submit structured program inquiries that persist and notify staff | Must |
| Accessible educational hub | Visitors can read articles, download real files, browse pictures, and open curated links managed directly by editors | Must |
| Low-friction VPS self-hosting | Entire application, database, and media storage deploy cleanly on the organization's own Linux VPS | Must |

---

## Functional Requirements

### FR-1: Editor Authentication & Session Management
- **Description**: Provide secure authentication for a single authenticated role (`Editor`). There is no separate Admin role—every authenticated Editor has full content management permissions. Public visitors do not require accounts.
- **Acceptance Criteria**:
  - Editors can sign in with email and password and sign out from any page (header and footer actions both work consistently).
  - Invalid credentials return a clear error message without leaking whether an email exists.
  - Authenticated sessions persist across page reloads via `HttpOnly`, `SameSite=Lax` cookies and expire cleanly on logout.
  - All write/delete API endpoints for CMS pages, sections, events, programs, projects, and resources reject unauthenticated requests with HTTP `401`.
  - Seeded/CLI-provisioned initial Editor account mechanism is provided for first VPS deployment (no hardcoded plaintext credentials in client-side code).
- **Priority**: Must
- **Related Stories**: Pending

### FR-2: Self-Service Full-Page Management (Page CRUD & Routing)
- **Description**: Authenticated Editors can create, edit, and delete entire pages directly in the web application without administrator/developer intervention. Changes publish live immediately (no draft state).
- **Acceptance Criteria**:
  - Every page has a real, shareable URL route (e.g., `/`, `/about`, `/team`, `/projects`, `/programs`, `/resources`, `/events`, `/contact`, and custom `/<slug>` pages) supporting browser Back/Forward navigation.
  - Authenticated Editors can create a new page by specifying a title, auto-generated (editable) URL slug, and optional inclusion/order in site navigation.
  - Authenticated Editors can rename pages, update navigation visibility/order, and delete entire pages after confirming in a clear delete-confirmation dialog.
  - Creating, updating, or deleting a page updates live navigation and public routes immediately on save.
  - Core system slugs cannot be duplicated; invalid or unknown slugs render a friendly `404` page.
- **Priority**: Must
- **Related Stories**: Pending

### FR-3: Self-Service Modular Section Editing (Part-of-Page CRUD)
- **Description**: Authenticated Editors can add, edit, reorder, and delete individual sections/blocks within any page using an intuitive visual editing interface tailored for non-technical users, publishing immediately on save.
- **Acceptance Criteria**:
  - When logged in, Editors see clear, non-intrusive inline controls on each page to **Add Section**, **Edit Section**, **Move Up / Move Down**, and **Delete Section**.
  - Supported section block types include at minimum: Hero Banner, Rich Text, Feature/Pillar Cards, Image / Photo Gallery, Call-to-Action (CTA), and Team/Profile Cards.
  - Deleting a section requires an explicit confirmation prompt to prevent accidental data loss.
  - Saving any section addition, edit, reorder, or deletion persists to the database and reflects immediately to public visitors (no draft/approval step).
  - Public (unauthenticated) visitors never see editing controls.
- **Priority**: Must
- **Related Stories**: Pending

### FR-4: Event Management & Real-Time Capacity Tracking
- **Description**: Provide a chronological events calendar for public visitors with category filtering, paired with Editor CRUD and strict, real-time seat capacity tracking.
- **Acceptance Criteria**:
  - Public visitors can browse upcoming events chronologically and filter by category (`All`, `Kids`, `Adults`, `Workplace`, `Community`).
  - Each event displays date, time, title, category, location, price/free label, description, and live remaining seats (e.g., `14 of 20 spots left`).
  - Authenticated Editors can create, edit, and delete events including setting maximum seat capacity (`max_capacity`) and viewing the list of registrants for each event.
  - When remaining seats equal `0`, the event displays a `Full` badge and disables the registration button.
  - Concurrent registration attempts are handled atomically in the database so total reserved seats never exceed `max_capacity`.
- **Priority**: Must
- **Related Stories**: Pending

### FR-5: Guest Event Registration & Automated Confirmation Emails
- **Description**: Allow public visitors to register for open events as guests (no account required) and automatically receive an email confirmation.
- **Acceptance Criteria**:
  - Visitors can open a registration form for any event with available seats, enter full name, email address, and number of seats (bounded by remaining capacity), and submit.
  - Registration form resets cleanly between submissions and validates required fields and email format.
  - On successful submission, the registration is stored in the database, remaining seats decrement immediately, and the UI confirms registration.
  - The system automatically sends an SMTP confirmation email to the visitor containing event title, date, time, location, and seats reserved.
  - If email delivery fails due to transient SMTP issues, the registration still persists, the error is logged server-side, and the user sees a confirmation noting their spot is reserved.
- **Priority**: Must
- **Related Stories**: Pending

### FR-6: Program Catalog & Inquiry-Only Shopping Experience
- **Description**: Provide a browsable catalog of LetzBeWell wellbeing programs segmented by beneficiary group (`Kids`, `Parents & Caregivers`, `Workplaces`, `Community`) where visitors can "shop" (select one or more programs) and submit an inquiry request (no online payment/checkout).
- **Acceptance Criteria**:
  - Public visitors can browse programs filtered by beneficiary group (`Kids`, `Parents & Caregivers`, `Workplaces`, `Community`), view full program details, target age/audience, format, and outcomes.
  - Visitors can add one or more programs to an inquiry list (or inquire directly from a single program) and submit an inquiry form with name, email, phone (optional), beneficiary type/organization name, estimated group size, and message.
  - No payment processing or billing details are collected.
  - Submitting an inquiry persists it in the database, sends an automated confirmation email to the visitor, and sends a notification email to LetzBeWell.
  - Authenticated Editors can add, edit, and delete programs and view submitted program inquiries.
- **Priority**: Must
- **Related Stories**: Pending

### FR-7: Educational Resources Hub (Articles, Files, Links & Pictures)
- **Description**: Provide a filterable educational hub where visitors can read articles, download real uploaded files, browse pictures/galleries, and follow curated external links—all manageable by Editors.
- **Acceptance Criteria**:
  - Public visitors can filter resources by type (`All`, `Articles`, `Files`, `Links`, `Pictures`).
  - **Articles**: Display formatted full article content on a dedicated route or accessible reader view with author and publish date.
  - **Files**: Clicking download serves the actual uploaded file (e.g., PDF, DOCX) with proper `Content-Disposition` headers and file size display.
  - **Links**: Open curated external resources safely (`target="_blank" rel="noopener noreferrer"`).
  - **Pictures**: Display uploaded educational graphics/photo galleries with lightbox viewing and alt text.
  - Authenticated Editors can create, edit, and delete items across all four resource types, including uploading and replacing files and pictures stored persistently on the VPS.
- **Priority**: Must
- **Related Stories**: Pending

### FR-8: Projects Showcase & Photo Gallery Management
- **Description**: Preserve and productionize the prototype's Projects section (`Present`, `Past`, `Future`) with persistent storage and multi-photo galleries managed by Editors.
- **Acceptance Criteria**:
  - Public visitors can filter projects by status (`All`, `Present`, `Past`, `Future`) and open a detail view showing full description, location, beneficiary group, impact statement, and photo gallery.
  - Authenticated Editors can create, edit, and delete projects, upload a cover image and additional gallery photos, or choose default illustrated covers.
  - Featured active (`Present`) projects automatically surface on the Home page.
- **Priority**: Should
- **Related Stories**: Pending

### FR-9: Public Contact Form & Organization Information
- **Description**: Provide LetzBeWell's direct contact details and a working contact form that persists messages and sends email notifications.
- **Acceptance Criteria**:
  - Visitors can view LetzBeWell's editable contact details (emails, Luxembourg address, hours) and submit a contact message (name, email, topic, message).
  - Submitted messages are saved in the database and emailed to LetzBeWell via SMTP, displaying a clear on-screen confirmation with an option to send another message.
  - Authenticated Editors can view submitted contact messages in the editor dashboard/inbox.
- **Priority**: Should
- **Related Stories**: Pending

### FR-10: Brand Continuity, Responsive Adaptive UX & Media Uploads
- **Description**: Preserve the LetzBeWell *"Warm Radiant Optimism"* visual identity from the prototype while upgrading accessibility, routing, and media handling for production.
- **Acceptance Criteria**:
  - Preserves the warm neutral palette (`#F5F3EE`, `#EBE8E0`, `#FAF9F6`, `#26221C`), Amber/Mint/Coral semantic accents, `Bricolage Grotesque` + `DM Sans` typography, and Heart-Sun-Leaf SVG emblem.
  - Responsive layout works cleanly from `320px` mobile screens (with mobile navigation + bottom-sheet dialogs) to desktop viewports (`1440px+`) with zero horizontal overflow.
  - Server validates all uploaded files and images by allowed MIME types and file size limits (max `10 MB` for images, `20 MB` for documents) and stores them on persistent VPS storage outside executable code paths.
  - Fixes all identified prototype defects (working footer logout, accurate team initials, escaped dynamic content, proper form resets, real URL routing).
- **Priority**: Must
- **Related Stories**: Pending

---

## Non-Functional Requirements

### Usability (Primary Success Metric)
| Requirement | Metric | Target |
|-------------|--------|--------|
| Non-technical Editor Task Time | Time to add, edit, or delete a page section or full page | ≤ 3 minutes without developer help |
| Editor Learning Curve | Steps to start editing from any page once logged in | ≤ 2 clicks |
| Destructive Action Safety | Accidental deletion prevention | 100% of delete actions require explicit confirmation modal |

### Performance
| Requirement | Metric | Target |
|-------------|--------|--------|
| Page Load Speed | Largest Contentful Paint (LCP) on 4G mobile | < 2.0 seconds |
| API Latency | p95 response time for read/write endpoints | < 250 ms |
| CSS & Asset Delivery | Compiled/purged production CSS (no runtime Tailwind CDN) | < 100 KB gzipped CSS |

### Security
| Requirement | Standard | Notes |
|-------------|----------|-------|
| Password Storage | Argon2id or bcrypt (cost ≥ 12) | Never store or embed plaintext credentials |
| Session Security | `HttpOnly`, `Secure` (HTTPS), `SameSite=Lax` cookies | Signed/stored server-side sessions |
| XSS & Injection Prevention | Strict HTML sanitization + parameterized DB queries | All CMS rich text and user inputs sanitized/escaped |
| Upload Security | MIME + magic-byte/extension allowlist + size caps | Images (JPEG/PNG/WebP/SVG sanitized or raster-only) ≤ 10 MB; Docs (PDF/DOCX) ≤ 20 MB |
| Abuse Protection | IP-based rate limiting | Applied to login, event RSVP, program inquiry, and contact form endpoints |

### Reliability & Data Integrity
| Requirement | Metric | Target |
|-------------|--------|--------|
| Seat Capacity Accuracy | Overbooking rate under concurrent RSVPs | 0% (atomic DB transaction / row-level lock) |
| Data Persistence | Storage durability on VPS | Persistent volume for DB + uploaded media with straightforward backup script |
| Email Delivery Resilience | Registration/inquiry availability if SMTP is down | Form submission succeeds and logs failed email for retry/visibility |

### Operability & Accessibility
| Requirement | Standard | Notes |
|-------------|----------|-------|
| VPS Deployment | Self-hosted single Linux VPS | Reproducible deployment (e.g., Docker Compose + HTTPS reverse proxy) running within ≤ 2 vCPU / 2 GB RAM |
| Accessibility | WCAG 2.1 AA baseline | Proper `role="dialog"`, `aria-modal="true"`, keyboard Escape & focus handling, ≥ 44px mobile touch targets |
| Localization Scope | Language at launch | English only; copy structured cleanly without blocking future LU/FR/DE additions |

---

## Constraints

### Technical Constraints

**Project-wide standards**: Required standards will be loaded from memory-bank standards folder by Construction Agent.

**Intent-specific constraints**:
- Must run self-hosted on the organization's own VPS (no mandatory paid third-party SaaS CMS or vendor lock-in).
- Must support SMTP-based transactional email delivery (configurable via environment variables).
- English-only UI and content at initial launch.
- Refactor from existing LetzBeWell single-file HTML prototype while preserving its brand design system.

### Business Constraints
- Single authenticated `Editor` role (no separate Admin role or complex multi-tier permissions).
- Program "shopping" is strictly inquiry-based (no payment gateway or e-commerce checkout).
- Immediate live publishing for CMS edits (no draft/staging approval workflow).

---

## Assumptions

| Assumption | Risk if Invalid | Mitigation |
|------------|-----------------|------------|
| Organization's VPS supports Docker or Node.js + database + persistent disk storage | Deployment friction on target host | Design portable single-VPS deployment with Docker Compose and clear `.env` config |
| Organization has or can configure an SMTP account (e.g., existing domain mail for `@letzbewell.lu`) | Confirmation emails cannot be sent | Make SMTP configurable via env vars and include graceful logging/fallback for local dev |
| Raster images (PNG/JPEG/WebP) cover editor photo uploads; SVG uploads restricted or sanitized | Stored XSS via malicious SVG upload | Restrict editor image uploads to safe raster formats (`jpg`, `png`, `webp`) while keeping built-in brand SVGs in app assets |
| Existing seeded content from the prototype (About, Team, Projects, Events, Resources, Beneficiaries) should be migrated as initial seed data | Empty site on first boot | Provide an idempotent seed script populating all prototype content |

---

## Open Questions

| Question | Owner | Due Date | Resolution |
|----------|-------|----------|------------|
| Which concrete tech stack (e.g., Next.js + PostgreSQL + Prisma, or Astro/SvelteKit/Express + SQLite/Postgres) should be recorded in `memory-bank/standards/tech-stack.md`? | User / Construction prep | Before Construction | Pending (will propose VPS-friendly default in System Context / Project Standards) |
