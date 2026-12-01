---
unit: 005-letzbewell-web-platform-ui
intent: 001-letzbewell-web-platform
unit_type: frontend
default_bolt_type: simple-construction-bolt
phase: inception
status: complete
created: 2026-12-01T19:32:00.000Z
updated: 2026-12-01T19:32:00.000Z
---

# Unit Brief: LetzBeWell Web Platform UI (`005-letzbewell-web-platform-ui`)

## Purpose

Deliver the production frontend application preserving LetzBeWell's *"Warm Radiant Optimism"* visual identity, real URL routing, mobile-first adaptive navigation, public visitor flows (events RSVP, program inquiry shop, resources hub, projects, contact), and an effortless inline visual CMS allowing non-technical Editors to add, edit, reorder, and delete sections or entire pages in ≤ 3 minutes.

## Scope

### In Scope
- Compiled Tailwind CSS design system preserving the prototype's palette (`#F5F3EE`, `#EBE8E0`, `#FAF9F6`, `#26221C`, Amber `#EBAF06`, Mint `#37BC94`, Coral `#E98282`), `Bricolage Grotesque` + `DM Sans` fonts, and Heart-Sun-Leaf SVG emblem
- Real browser routing (including dynamic `/<slug>` CMS pages and friendly `404` page)
- Adaptive desktop pill nav + mobile quick-swipe strip, drawer, fixed bottom thumb bar, and accessible modals/bottom sheets (`role="dialog"`, `aria-modal="true"`, Escape & focus handling, scroll lock)
- Consistent header & footer Editor login/logout UI (fixing prototype logout bug)
- Inline Visual Page & Section Editor (Add/Edit/Move Up/Move Down/Delete sections + Page Manager to create, rename, nav-toggle, and delete entire pages with confirmation dialogs and immediate live publish)
- Events Calendar + real-time seat display + Guest RSVP modal (with clean form reset) + Editor event/registrants manager
- Program Catalog ("Shop Programs") with beneficiary tabs, multi-program inquiry basket, inquiry form, and Editor program/inquiries manager
- Resources Hub (Articles reader, real File downloads, External Links, Picture lightbox) + Editor resource uploader
- Projects Showcase + multi-photo gallery + Contact Form & Editor inbox
- Fixes all prototype defects (team initials `HL`, escaped dynamic content, form resets, real routing)

### Out of Scope
- Backend persistence, transactional locking, password hashing, and SMTP transport (owned by Units `001`–`004`)
- Multilingual UI switcher (English only at launch)

---

## Assigned Requirements

| FR | Requirement | Priority |
|----|-------------|----------|
| FR-10 | Brand Continuity, Responsive Adaptive UX & Media Uploads (UI) | Must |
| FR-1..FR-9 (UI) | User-facing interfaces & inline Editor controls for Auth, CMS, Events, Programs, Resources, Projects & Contact | Must |

---

## Domain Concepts

### Key Entities
| Entity | Description | Attributes |
|--------|-------------|------------|
| `EditorToolbarState` | Client auth & editing overlay state | `isAuthenticated`, `editor`, `activeModal`, `editingSectionId` |
| `ProgramInquiryBasket` | Client-side list of programs visitor is "shopping" to inquire about | `selectedPrograms[]`, `isOpen` |

### Key Operations
| Operation | Description | Inputs | Outputs |
|-----------|-------------|--------|---------|
| `renderDynamicPage` | Render ordered CMS section blocks for current route | `Page` + `PageSection[]` | Responsive page view + inline Editor controls if signed in |
| `inlineEditSection` | Open intuitive section editor modal/drawer and save live | `section`, updated fields, uploaded image | Live updated page UI |
| `managePages` | Create, edit nav settings, or delete entire pages | Page form / delete confirmation | Updated nav + route navigation |
| `submitGuestRsvp` | Register visitor for event and refresh live seat count | `event_id`, guest details | Confirmed badge + decremented seat count |
| `submitProgramInquiry` | Collect 1+ selected programs and submit inquiry | `selectedPrograms[]`, requester form | Confirmation view + cleared basket |

---

## Story Summary

| Metric | Count |
|--------|-------|
| Total Stories | 6 |
| Must Have | 6 |
| Should Have | 0 |
| Could Have | 0 |

### Stories

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-design-system-and-adaptive-shell` | Brand design system, real routing, responsive shell & Editor auth UI | Must | Planned |
| `002-dynamic-page-renderer-and-page-manager` | Dynamic section renderer & full-page manager UI (create/edit/delete pages) | Must | Planned |
| `003-inline-visual-section-editor` | Non-technical inline visual section editor (add/edit/reorder/delete blocks) | Must | Planned |
| `004-events-calendar-and-rsvp-ui` | Events calendar, live capacity display, guest RSVP & Editor event manager | Must | Planned |
| `005-program-shop-and-inquiry-ui` | Program catalog, multi-program inquiry basket & Editor program manager | Must | Planned |
| `006-resources-projects-and-contact-ui` | Resources hub (articles/files/links/pictures), projects gallery & contact UI | Must | Planned |

---

## Dependencies

### Depends On
| Unit | Reason |
|------|--------|
| `001-auth-and-media` | Login/logout/session status and file/image uploads |
| `002-page-cms` | Dynamic page routes, nav links, and section CRUD/reordering |
| `003-events-and-programs` | Events, live RSVPs, Program catalog, inquiries, and contact submissions |
| `004-resources-and-showcase` | Resources (articles, files, links, pictures) and Projects galleries |

### Depended By
| Unit | Reason |
|------|--------|
| None | Top-level user-facing presentation unit |

### External Dependencies
| System | Purpose | Risk |
|--------|---------|------|
| Google Fonts (or self-hosted font files) | `Bricolage Grotesque` & `DM Sans` typography | Low (self-hostable for privacy/speed) |

---

## Technical Context

### Suggested Technology
Compiled Tailwind CSS + full-stack TypeScript frontend framework (aligned with `memory-bank/standards/tech-stack.md`).

### Integration Points
| Integration | Type | Protocol |
|-------------|------|----------|
| Backend Units `001`–`004` | REST / Server Actions | HTTP / JSON & Multipart |

### Data Storage
| Data | Type | Volume | Retention |
|------|------|--------|-----------|
| Transient UI state (inquiry basket) | Browser SessionStorage | Tiny | Browser session |

---

## Constraints

- **Primary Success Metric**: A non-technical Editor must be able to add, edit, or delete a page section or full page in ≤ 3 minutes with ≤ 2 clicks to start editing.
- All delete actions (sections, pages, events, programs, resources, projects) MUST require an explicit confirmation dialog.
- Compiled production CSS < 100 KB gzipped (no Tailwind CDN script).
- Mobile LCP < 2.0s and zero horizontal overflow down to `320px` width.

---

## Success Criteria

### Functional
- [ ] Non-technical inline editor works smoothly on both desktop and mobile viewports
- [ ] All public flows (Events RSVP, Program Shop inquiry, Resources download/reader/lightbox, Projects, Contact) work end-to-end
- [ ] Header and footer auth controls reflect real session state and log out reliably

### Non-Functional
- [ ] WCAG 2.1 AA dialog accessibility (`role="dialog"`, `aria-modal="true"`, Escape & focus handling)
- [ ] Mobile touch targets ≥ 44px; LCP < 2.0s

### Quality
- [ ] Component and E2E tests cover public visitor journeys and Editor CMS workflows
- [ ] All acceptance criteria met

---

## Bolt Suggestions

| Bolt | Type | Stories | Objective |
|------|------|---------|-----------|
| `006-letzbewell-web-platform-ui` | Simple | `001-design-system-and-adaptive-shell`, `002-dynamic-page-renderer-and-page-manager`, `003-inline-visual-section-editor` | Brand shell, routing, dynamic page renderer & non-technical inline visual CMS |
| `007-letzbewell-web-platform-ui` | Simple | `004-events-calendar-and-rsvp-ui`, `005-program-shop-and-inquiry-ui`, `006-resources-projects-and-contact-ui` | Events RSVP, Program Shop inquiry basket, Resources Hub, Projects & Contact UIs |
