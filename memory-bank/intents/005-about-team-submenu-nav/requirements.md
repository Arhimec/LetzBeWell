---
intent: 005-about-team-submenu-nav
phase: inception
status: complete
created: 2026-12-14T18:49:00.000Z
updated: 2026-12-14T18:49:00.000Z
---

# Requirements: Nest Team Under About & Redo Top Menu Bar

## Intent Overview

Reorganize LetzBeWell's top navigation so **Team** (`/team`) lives under **About** (`/about`) instead of occupying its own top-level slot, streamlining the top menu bar to 7 crisp top-level items (`Home`, `About ▾`, `Projects`, `Resources`, `Programs`, `Events`, `Contact`) while keeping `/about` and `/team` independently editable in the CMS with zero data loss.

## Functional Requirements

### FR-1: Hierarchical Navigation Model (`About` → `About Us` & `Our Team`)
- **Description**: Update `buildSiteNavItems` in `src/components/shell/navigation.ts` to support nested `children` submenu items and nest the CMS `team` page inside `about` rather than rendering `team` at top level.
- **Acceptance Criteria**:
  - Top-level navigation order becomes `Home`, `About`, `Projects`, `Resources`, `Programs`, `Events`, `Contact` (followed by any additional custom CMS pages).
  - When `team` is visible in CMS navigation, `About` carries submenu children: **About Us** (`/about`) and **Our Team** (`/team`, reflecting any custom page title set by Editors).
  - If an Editor hides or deletes `team` in Page Manager, `About` gracefully renders as a direct link to `/about` with no empty dropdown.
- **Priority**: Must

### FR-2: Redesigned Accessible Top Menu Bar & Mobile Navigation
- **Description**: Redesign the desktop pill bar and mobile navigation in `src/components/shell/SiteHeader.tsx` to support dropdown submenus cleanly without overflow clipping and with full keyboard/touch accessibility.
- **Acceptance Criteria**:
  - Desktop pill navigation renders `About ▾` with an accessible dropdown menu (`aria-haspopup="menu"`, `aria-expanded`, hover + click toggle, Escape key close, click-outside close, and auto-close on route change) showing **About Us** and **Our Team** with subtle descriptions.
  - The `About ▾` top-level pill highlights as active whenever the visitor is on `/about` or `/team`, and the active child item displays `aria-current="page"`.
  - No CSS overflow clipping occurs on the dropdown menu, and zero horizontal overflow occurs down to `320px` mobile viewports.
  - Mobile full navigation drawer renders **About** cleanly with nested **About Us** and **Our Team** sub-links; mobile quick-swipe strip reflects the streamlined top-level bar.
- **Priority**: Must
