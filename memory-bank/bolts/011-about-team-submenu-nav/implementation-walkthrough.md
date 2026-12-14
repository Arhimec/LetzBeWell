---
stage: implement
bolt: 011-about-team-submenu-nav
created: 2026-12-14T19:26:30Z
---

## Implementation Walkthrough: Nest Team Under About & Redo Top Menu Bar

### Summary

Reorganized the navigation model so the editable **Team** (`/team`) page nests cleanly under **About** (`/about`), streamlining the top menu bar to 7 top-level items with an accessible unclipped desktop dropdown, contextual mobile sub-navigation strip, and grouped mobile drawer links while keeping existing live CMS pages untouched.

### Files Modified

- ✅ `src/components/shell/navigation.ts`: Extended navigation item metadata with optional submenu children and descriptions, added active-state matching across parent and child routes, and updated `buildSiteNavItems` to nest `team` under `about` (`About Us` + `Our Team`) with clean fallback if `team` is hidden.
- ✅ `src/components/shell/SiteHeader.tsx`: Redesigned the desktop pill bar (`overflow-visible` so dropdowns never clip) with hover/click/keyboard-accessible **About ▾** submenu (`Escape`, outside-click, and route-change dismissal), highlighted parent pills across nested routes, added a contextual mobile sub-strip on `/about` and `/team`, and grouped nested pages inside the mobile drawer.
