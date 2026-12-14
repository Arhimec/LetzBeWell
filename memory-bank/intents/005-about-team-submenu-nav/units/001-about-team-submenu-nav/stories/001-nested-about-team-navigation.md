---
id: 001-nested-about-team-navigation
unit: 001-about-team-submenu-nav
intent: 005-about-team-submenu-nav
status: complete
priority: must
created: 2026-12-14T18:49:00.000Z
assigned_bolt: 011-about-team-submenu-nav
implemented: true
---

# Story: 001-nested-about-team-navigation

## User Story

**As a** public visitor or Editor navigating LetzBeWell on desktop or mobile  
**I want** the **Team** page grouped under **About** in a cleaner top menu bar  
**So that** the header stays uncluttered while both **About Us** and **Our Team** remain easy to find and independently editable  

## Acceptance Criteria

- [ ] **Given** `buildSiteNavItems` receives core CMS pages (`home`, `about`, `team`) and custom pages, **When** building top-level navigation, **Then** top-level hrefs are `['/', '/about', '/projects', '/resources', '/programs', '/events', '/contact', ...custom]` and `about.children` contains `/about` (**About Us**) and `/team` (**Our Team** or custom CMS title)
- [ ] **Given** an Editor hides `team` from navigation (`showInNav: false`), **When** building navigation, **Then** `/about` has no `children` and renders as a direct link
- [ ] **Given** a desktop visitor hovers or clicks **About ▾** in `SiteHeader`, **When** opened, **Then** a crisp unclipped dropdown card lists **About Us** and **Our Team**, closes on Escape/outside-click/navigation, and highlights **About ▾** as active on both `/about` and `/team`
- [ ] **Given** a mobile visitor opens the navigation drawer, **When** viewing **About**, **Then** **About Us** (`/about`) and **Our Team** (`/team`) appear cleanly grouped with ≥ 44px touch targets
