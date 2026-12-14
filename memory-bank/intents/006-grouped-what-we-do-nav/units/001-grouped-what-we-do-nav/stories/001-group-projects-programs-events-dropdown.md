---
id: 001-group-projects-programs-events-dropdown
unit: 001-grouped-what-we-do-nav
intent: 006-grouped-what-we-do-nav
status: complete
priority: must
created: 2026-12-14T19:40:00.000Z
assigned_bolt: 012-grouped-what-we-do-nav
implemented: true
---

# Story: 001-group-projects-programs-events-dropdown

## User Story

**As a** visitor browsing LetzBeWell on desktop or mobile  
**I want** **Projects**, **Programs**, and **Events** grouped under a single **What We Do ▾** dropdown menu  
**So that** the top menu bar is clean, uncluttered, and easy to scan  

## Acceptance Criteria

- [ ] **Given** `buildSiteNavItems` runs with core CMS pages and custom pages, **When** building top-level navigation, **Then** top-level items are `Home`, `About`, `What We Do`, `Resources`, `Contact` (followed by custom pages)
- [ ] **Given** the `What We Do` nav item, **When** inspected, **Then** its `children` are **Projects** (`/projects`), **Programs** (`/programs`), and **Events** (`/events`) with descriptions
- [ ] **Given** a visitor is on `/projects`, `/programs`, or `/events`, **When** checking active state via `isNavItemActive`, **Then** **What We Do** highlights as active and the mobile contextual sub-strip shows `Projects | Programs | Events`
- [ ] **Given** a custom page or route matches a nested child href (`/projects`, `/programs`, `/events`), **When** building navigation, **Then** it is never duplicated at top level
