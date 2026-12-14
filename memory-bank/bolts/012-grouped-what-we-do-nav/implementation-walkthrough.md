---
stage: implement
bolt: 012-grouped-what-we-do-nav
created: 2026-12-14T19:41:20Z
---

## Implementation Walkthrough: Group Projects, Programs & Events Under "What We Do"

### Summary

Grouped **Projects**, **Programs**, and **Events** under a single top-level **What We Do ▾** dropdown in the navigation builder, streamlining LetzBeWell's primary top menu bar to 5 clean items (`Home | About ▾ | What We Do ▾ | Resources | Contact`) across desktop dropdown, contextual mobile sub-strip, and mobile navigation drawer.

### Files Modified

- ✅ `src/components/shell/navigation.ts`: Replaced the three separate top-level module links with a grouped **What We Do** navigation item containing **Projects**, **Programs**, and **Events** children (with descriptions), and expanded reserved-route deduplication to include all nested child hrefs.
- ✅ `src/components/shell/SiteHeader.tsx`: Updated mobile quick-swipe strip item keying to use stable `item.key` values for grouped navigation entries.
