---
intent: 001-letzbewell-web-platform
phase: inception
status: units-defined
created: 2026-12-01T19:32:00Z
updated: 2026-12-01T19:32:00Z
---

# Units: LetzBeWell Web Platform (`001-letzbewell-web-platform`)

## Overview

Decomposed using `full-stack-web` architecture into **4 domain-driven backend units** and **1 feature-based frontend unit**. Each backend unit owns a cohesive bounded context and database tables; the frontend unit delivers the responsive *"Warm Radiant Optimism"* web interface and non-technical inline visual editor.

## Requirement-to-Unit Mapping

- **FR-1** (Editor Authentication & Session Management) → `001-auth-and-media`
- **FR-2** (Self-Service Full-Page Management & Routing) → `002-page-cms`
- **FR-3** (Self-Service Modular Section Editing) → `002-page-cms`
- **FR-4** (Event Management & Real-Time Capacity Tracking) → `003-events-and-programs`
- **FR-5** (Guest Event Registration & Automated Confirmation Emails) → `003-events-and-programs`
- **FR-6** (Program Catalog & Inquiry-Only Shopping Experience) → `003-events-and-programs`
- **FR-7** (Educational Resources Hub: Articles, Files, Links, Pictures) → `004-resources-and-showcase`
- **FR-8** (Projects Showcase & Photo Gallery Management) → `004-resources-and-showcase`
- **FR-9** (Public Contact Form & Organization Information) → `003-events-and-programs`
- **FR-10** (Brand Continuity, Responsive Adaptive UX & Media Uploads) → `005-letzbewell-web-platform-ui` *(with media storage API provided by `001-auth-and-media`)*

---

## Units List

| Unit | Type | Default Bolt Type | Assigned FRs | Stories | Priority |
|------|------|-------------------|--------------|---------|----------|
| `001-auth-and-media` | backend | `ddd-construction-bolt` | FR-1, FR-10 (storage) | 3 | Must |
| `002-page-cms` | backend | `ddd-construction-bolt` | FR-2, FR-3 | 4 | Must |
| `003-events-and-programs` | backend | `ddd-construction-bolt` | FR-4, FR-5, FR-6, FR-9 | 6 | Must |
| `004-resources-and-showcase` | backend | `ddd-construction-bolt` | FR-7, FR-8 | 4 | Must |
| `005-letzbewell-web-platform-ui` | frontend | `simple-construction-bolt` | FR-10 (and UI for FR-1..FR-9) | 6 | Must |

---

## Dependency Graph

```text
             001-auth-and-media
            /         |         \
           ▼          ▼          ▼
    002-page-cms  003-events-  004-resources-
                  and-programs  and-showcase
            \         |         /
             ▼        ▼        ▼
       005-letzbewell-web-platform-ui
```

- **No circular dependencies**: `001-auth-and-media` is the shared foundation; `002`, `003`, and `004` can be constructed in parallel once `001` is complete; `005` integrates all APIs into the unified public & inline-editor UI.
