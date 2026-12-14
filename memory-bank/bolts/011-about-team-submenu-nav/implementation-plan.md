---
stage: plan
bolt: 011-about-team-submenu-nav
created: 2026-12-14T18:49:00Z
---

## Implementation Plan: Nest Team Under About & Redo Top Menu Bar

### Objective

Move the editable **Team** (`/team`) page under the **About** (`/about`) section in navigation and redesign the top menu bar (`SiteHeader`) with a clean, unclipped, accessible dropdown submenu on desktop and grouped nested links in the mobile drawer while leaving existing SQLite content on `/about` and `/team` untouched.

### Deliverables

- **Hierarchical Navigation Builder (`src/components/shell/navigation.ts`)**:
  - Extend `SiteNavItem` with optional `description?: string` and `children?: SiteNavItem[]`.
  - Add pure helper `isNavItemActive(pathname: string, item: SiteNavItem): boolean` that checks both `item.href` and any `item.children` hrefs so parent pills (e.g., `About`) highlight cleanly on both `/about` and `/team`.
  - Update `buildSiteNavItems(cmsNavPages)` so top-level `leadingCore` includes `home` and `about` (excluding `team` from top level). When a visible `team` page exists in `cmsNavPages`, attach `children` to `about`:
    - `About Us` (`/about`, description `"Mission, vision & values"`)
    - `Our Team` (`/team`, using custom CMS title if renamed from `"Team"`, description `"Founder & facilitators"`)
  - If `team` is hidden (`showInNav: false`) or removed, `about` stays a direct link `/about` without `children`.

- **Redesigned Top Menu Bar & Mobile Navigation (`src/components/shell/SiteHeader.tsx`)**:
  - Replace `overflow-x-auto` on the desktop `<nav>` pill bar with `overflow-visible` so dropdown panels are never clipped by CSS overflow rules, using clean responsive spacing (`px-3 lg:px-4`) across the 7 streamlined top-level items.
  - For any `SiteNavItem` with `children` (specifically **About ▾**):
    - Render an interactive trigger button with an animated chevron (`aria-haspopup="menu"`, `aria-expanded`) inside a `relative` wrapper with smooth hover-open/close (on desktop pointers) and click toggle (for touch/keyboard), plus `Escape` key closing, outside-click dismissal, and automatic closing on route change.
    - Render a warm elevated dropdown panel (`rounded-2xl bg-surfaceLight border border-neutralTone/25 shadow-lg p-1.5 min-w-[220px] z-50`) listing **About Us** (`/about`) and **Our Team** (`/team`) with title + subtle subtitle and clear active-page styling (`aria-current="page"`).
  - Update Mobile Quick-Swipe Strip (`< 768px`) to use `isNavItemActive` (showing the streamlined 7 top-level items cleanly) and, when visiting `/about` or `/team`, show a subtle contextual 2-pill sub-bar (`About Us` | `Our Team`) right underneath on mobile so mobile visitors can switch between About and Team in 1 tap!
  - Update Mobile Full Navigation Drawer (`#mobile-nav-drawer`) so items with `children` display a clear section header + indented `About Us` (`/about`) and `Our Team` (`/team`) links (`min-h-[44px]` touch targets).

- **Automated Tests (`tests/unit/ui-shell-and-cms-renderer.test.ts`)**:
  - Update `buildSiteNavItems` test to verify `team` is nested under `about.children` instead of top level, verify fallback when `team` is hidden, and verify `isNavItemActive` highlights `About` on both `/about` and `/team`.

### Verification Plan

- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` with zero errors.
- After Stage 3 approval, complete Bolt `011`, commit & push to `origin/main`, redeploy Cloud Run `letzbewell-web`, and smoke-test `/`, `/about`, and `/team`.
