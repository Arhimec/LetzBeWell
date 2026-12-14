---
unit: 001-about-team-submenu-nav
intent: 005-about-team-submenu-nav
unit_type: frontend
default_bolt_type: simple-construction-bolt
phase: inception
status: complete
created: 2026-12-14T18:49:00.000Z
updated: 2026-12-14T18:49:00.000Z
---

# Unit Brief: About & Team Submenu Navigation (`001-about-team-submenu-nav`)

## Purpose

Streamline LetzBeWell's top menu bar by nesting the editable **Team** (`/team`) page under **About** (`/about`) in an accessible desktop dropdown and nested mobile drawer while keeping existing CMS pages and live edits 100% intact.

## Scope

### In Scope
- Extend `SiteNavItem` and `buildSiteNavItems` in `src/components/shell/navigation.ts` to nest `team` under `about.children`
- Redesign desktop pill navigation in `src/components/shell/SiteHeader.tsx` with accessible hover/click/keyboard **About ▾** dropdown (`overflow-visible`, active state propagation, Escape/outside-click/route-change closing)
- Update mobile navigation drawer in `src/components/shell/SiteHeader.tsx` to display indented **About Us** and **Our Team** links under **About**
- Update navigation unit tests in `tests/unit/ui-shell-and-cms-renderer.test.ts` and add header dropdown rendering assertions

### Out of Scope
- Deleting or migrating SQLite rows for `/about` or `/team` (both remain independently editable CMS pages)

---

## Story Summary

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-nested-about-team-navigation` | Nest Team under About dropdown and redesign responsive top menu bar | Must | Planned |
