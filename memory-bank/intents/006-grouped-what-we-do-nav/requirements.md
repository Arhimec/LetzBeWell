---
intent: 006-grouped-what-we-do-nav
phase: inception
status: complete
created: 2026-12-14T19:40:00.000Z
updated: 2026-12-14T19:40:00.000Z
---

# Requirements: Group Projects, Programs & Events Under "What We Do"

## Intent Overview

Further streamline LetzBeWell's top menu bar by grouping **Projects** (`/projects`), **Programs** (`/programs`), and **Events** (`/events`) under a single top-level **"What We Do ▾"** dropdown menu, resulting in an ultra-clean 5-item primary navigation bar: **`Home | About ▾ | What We Do ▾ | Resources | Contact`** (followed by any custom CMS pages).

## Functional Requirements

### FR-1: Grouped "What We Do" Navigation Model
- **Description**: Update `buildSiteNavItems` in `src/components/shell/navigation.ts` to combine `Projects`, `Programs`, and `Events` into a single `what-we-do` parent `SiteNavItem` with nested `children`.
- **Acceptance Criteria**:
  - Top-level navigation order becomes `Home`, `About`, `What We Do`, `Resources`, `Contact` (followed by any custom CMS pages).
  - `What We Do` contains three submenu children in order:
    - **Projects** (`/projects`) — *"Active & past initiatives"*
    - **Programs** (`/programs`) — *"Wellbeing workshops & catalog"*
    - **Events** (`/events`) — *"Upcoming calendar & RSVP"*
  - `isNavItemActive` marks **What We Do** active whenever the visitor is on `/projects`, `/programs`, or `/events`.
  - Custom CMS pages never duplicate reserved child routes (`/projects`, `/programs`, `/events`).
- **Priority**: Must

### FR-2: Responsive Desktop Dropdown & Mobile Sub-Navigation
- **Description**: Ensure `SiteHeader.tsx` renders **What We Do ▾** cleanly across desktop pill navigation, mobile quick-swipe strip (with contextual 3-pill sub-bar `Projects | Programs | Events`), and mobile drawer without breaking accessibility or mobile touch targets.
- **Acceptance Criteria**:
  - Desktop pill bar renders **What We Do ▾** with click/hover toggle, `Escape` and outside-click dismissal, active child highlighting (`aria-current="page"`), and zero overflow clipping.
  - Mobile quick-swipe strip displays a contextual `Projects | Programs | Events` sub-strip whenever visiting `/projects`, `/programs`, or `/events`.
  - Mobile drawer displays **Projects**, **Programs**, and **Events** grouped cleanly under **What We Do**.
- **Priority**: Must
