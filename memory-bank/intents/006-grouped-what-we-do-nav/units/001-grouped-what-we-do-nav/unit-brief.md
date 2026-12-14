---
unit: 001-grouped-what-we-do-nav
intent: 006-grouped-what-we-do-nav
unit_type: frontend
default_bolt_type: simple-construction-bolt
phase: inception
status: complete
created: 2026-12-14T19:40:00.000Z
updated: 2026-12-14T19:40:00.000Z
---

# Unit Brief: Grouped "What We Do" Navigation (`001-grouped-what-we-do-nav`)

## Purpose

Group **Projects** (`/projects`), **Programs** (`/programs`), and **Events** (`/events`) under a single top-level **What We Do ▾** dropdown menu, streamlining the top menu bar to 5 clean primary items (`Home | About ▾ | What We Do ▾ | Resources | Contact`).

## Scope

### In Scope
- Update `RESERVED_MODULE_LINKS` and reserved-route deduplication in `src/components/shell/navigation.ts`
- Verify `SiteHeader.tsx` renders **What We Do ▾** cleanly on desktop pill bar, mobile quick-swipe + contextual sub-strip, and mobile drawer
- Update navigation unit tests in `tests/unit/ui-shell-and-cms-renderer.test.ts`

### Out of Scope
- Changing URLs for `/projects`, `/programs`, or `/events` (all routes remain unchanged)

---

## Story Summary

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-group-projects-programs-events-dropdown` | Group Projects, Programs, and Events under "What We Do" dropdown | Must | Planned |
