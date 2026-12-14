---
stage: plan
bolt: 012-grouped-what-we-do-nav
created: 2026-12-14T19:40:00Z
---

## Implementation Plan: Group Projects, Programs & Events Under "What We Do"

### Objective

Streamline the primary top menu bar to 5 core items (`Home`, `About ▾`, `What We Do ▾`, `Resources`, `Contact`) by grouping **Projects**, **Programs**, and **Events** inside a **What We Do ▾** dropdown menu reusing the accessible dropdown and mobile sub-strip architecture from Bolt `011`.

### Deliverables

- **Grouped Navigation Configuration (`src/components/shell/navigation.ts`)**:
  - Update `RESERVED_MODULE_LINKS` to expose:
    - `what-we-do` (`label: 'What We Do'`, `href: '/projects'`, with `children`: **Projects** `/projects`, **Programs** `/programs`, **Events** `/events` and concise descriptions)
    - `resources` (`/resources`)
    - `contact` (`/contact`)
  - Collect all reserved hrefs (both top-level and nested child hrefs) when filtering `customPages` so no custom page duplicates `/projects`, `/programs`, or `/events`.
- **Header Polish (`src/components/shell/SiteHeader.tsx`)**:
  - Verify `SiteHeader` already renders any `SiteNavItem` with `children` cleanly (desktop **What We Do ▾** hover/click/Escape dropdown, mobile contextual 3-pill sub-strip `Projects | Programs | Events`, and grouped mobile drawer card); ensure the mobile quick-swipe strip uses `item.key` as React key so grouped items never collide with child hrefs.
- **Automated Tests (`tests/unit/ui-shell-and-cms-renderer.test.ts`)**:
  - Update navigation test assertions to verify top-level order (`Home`, `About`, `What We Do`, `Resources`, `Contact`, custom pages), `What We Do` children (`Projects`, `Programs`, `Events`), and `isNavItemActive` returning `true` on `/projects`, `/programs`, and `/events`.

### Verification Plan

- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` with zero errors.
- After Stage 3 approval, complete Bolt `012`, push to `origin/main`, redeploy Cloud Run `letzbewell-web`, and smoke-test `/`, `/projects`, `/programs`, and `/events`.
