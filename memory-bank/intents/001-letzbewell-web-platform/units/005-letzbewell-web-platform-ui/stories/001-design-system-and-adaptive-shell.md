---
id: 001-design-system-and-adaptive-shell
unit: 005-letzbewell-web-platform-ui
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:36:00.000Z
assigned_bolt: 006-letzbewell-web-platform-ui
implemented: true
---

# Story: 001-design-system-and-adaptive-shell

## User Story

**As a** public visitor or Editor on desktop or mobile  
**I want** the production website to preserve LetzBeWell's *"Warm Radiant Optimism"* visual identity with real URL navigation, accessible modals, and consistent Editor sign-in/sign-out controls  
**So that** the site feels warm, fast, trustworthy, and effortless to navigate on any screen  

## Acceptance Criteria

- [ ] **Given** the production build, **When** loaded in a browser, **Then** compiled/purged Tailwind CSS (< 100 KB gzipped, zero runtime CDN script) renders the exact warm palette (`#F5F3EE`, `#EBE8E0`, `#FAF9F6`, `#26221C`, `#EBAF06`, `#37BC94`, `#E98282`), `Bricolage Grotesque` + `DM Sans` fonts, and Heart-Sun-Leaf SVG emblem
- [ ] **Given** a visitor navigates between pages (including custom CMS pages), **When** clicking links or using browser Back/Forward, **Then** real URL routes update cleanly and unknown slugs show a friendly `404` page
- [ ] **Given** a mobile viewport (`320px`–`767px`), **When** browsing any page, **Then** there is zero horizontal overflow, touch targets are ≥ 44px, and the mobile quick-swipe strip, drawer, bottom bar, and bottom-sheet dialogs function smoothly
- [ ] **Given** any open modal or bottom sheet, **When** active, **Then** it includes `role="dialog"`, `aria-modal="true"`, Escape key closing, focus management, and background body scroll lock
- [ ] **Given** an authenticated Editor clicks Log Out in either the header or footer, **When** clicked, **Then** `POST /api/auth/logout` executes, the session clears, and Editor controls immediately disappear (fixing the prototype footer logout bug)

## Technical Notes

- Fix prototype minor defects during migration (e.g., Hanna Lindqvist avatar initials `HL` instead of `HB`, zero hardcoded credentials in the login modal).
- Label login/session state clearly as `Editor` (not `Admin`).

## Dependencies

### Requires
- `001-auth-and-media` (`001-editor-login-and-session`)
- `002-page-cms` (`001-page-crud-and-routing`)

### Enables
- `002-dynamic-page-renderer-and-page-manager`
- `003-inline-visual-section-editor`
- `004-events-calendar-and-rsvp-ui`
- `005-program-shop-and-inquiry-ui`
- `006-resources-projects-and-contact-ui`

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Editor session expires while editing | Graceful re-login prompt without losing visible page content |
| Viewport resized from mobile to desktop while drawer is open | Drawer auto-closes cleanly |

## Out of Scope

- Dark mode or multilingual language switcher (English only at launch)
