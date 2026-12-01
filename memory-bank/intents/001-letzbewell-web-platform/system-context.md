---
intent: 001-letzbewell-web-platform
phase: inception
status: context-defined
updated: 2026-12-01T19:31:00Z
---

# LetzBeWell Web Platform - System Context

## System Overview

The **LetzBeWell Web Platform** is a production, self-hosted full-stack web application refactored from the single-file LetzBeWell HTML prototype. It serves two primary audiences on a single organization-owned Linux VPS:

1. **Public Visitors** (kids, parents/caregivers, wider community members, and companies) who discover and register for wellbeing events, browse and inquire about LetzBeWell programs, read educational articles, download files, explore pictures/links, view projects, and contact the nonprofit.
2. **Authenticated Editors** (non-technical LetzBeWell staff/collaborators using a single `Editor` role—no separate Admin role) who directly add, edit, reorder, and delete modular page sections or entire pages, upload files and pictures, and manage events, programs, projects, resources, and incoming submissions with immediate live publishing.

## Actors

- **Public Visitor (Human — Kids, Parents, Community, Companies)**: Accesses public pages, browses programs, registers for events as a guest, downloads files, reads articles, views pictures/projects, and submits program inquiries or contact messages via desktop or mobile web browser.
- **Authenticated Editor (Human — Nonprofit Staff / Collaborators)**: Signs in with email and password (single `Editor` role) to manage full pages, modular page sections, events (and registrant lists), programs (and inquiries), educational resources (articles, files, links, pictures), projects, and contact inbox via inline visual editing controls.
- **VPS Operator (Human — One-time Setup / Maintenance)**: Provisions the Linux VPS environment variables (database, SMTP credentials, initial editor bootstrap, TLS/reverse proxy) and periodic volume backups.

## Context Diagram

```mermaid
C4Context
    title System Context - LetzBeWell Web Platform (001-letzbewell-web-platform)

    Person(visitor, "Public Visitor", "Kids, parents, community, and companies browsing, registering for events, inquiring about programs, and accessing resources")
    Person(editor, "Authenticated Editor", "Non-technical LetzBeWell staff managing pages, sections, events, programs, projects, and resources directly")

    System(platform, "LetzBeWell Web Platform", "Self-hosted full-stack web application & inline CMS running on organization VPS")

    System_Ext(smtp, "SMTP Email Service", "External/organization mail server delivering event confirmation, inquiry, and contact emails")
    System_Ext(extLinks, "External Resource Portals", "Curated third-party websites (e.g., KJT Luxembourg, UNICEF/WHO) opened from Resources Hub")
    System_Ext(vpsStorage, "VPS Persistent Storage", "Local database and persistent disk volume for uploaded PDFs, documents, and images")

    Rel(visitor, platform, "Browses pages, registers for events, submits program inquiries & contact forms", "HTTPS")
    Rel(editor, platform, "Authenticates and adds/edits/deletes pages, sections, media, events, programs, resources", "HTTPS")
    Rel(platform, smtp, "Sends event RSVP confirmations, inquiry receipts, and staff notifications", "SMTP / TLS")
    Rel(platform, vpsStorage, "Reads/writes structured data and uploaded files/pictures", "Local DB / Filesystem Volume")
    Rel(visitor, extLinks, "Navigates to curated external links", "HTTPS")
```

## External Integrations

- **SMTP Email Service (Outbound — SMTP/TLS)**: Delivers automated event registration confirmations to guests, inquiry receipts to requesters, and notifications to LetzBeWell staff for program inquiries and contact messages. Failure is non-blocking (logged server-side while DB records persist).
- **VPS Persistent Storage (Bidirectional — Local DB & Disk Volume)**: Stores relational data (pages, sections, users/sessions, events, registrations, programs, inquiries, resources, projects, contact messages) and uploaded binary media (images and downloadable documents) safely outside executable paths.
- **Curated External Resource Portals (Outbound — Browser Links)**: External informational links (e.g., `kjt.lu`, `unicef.org`) surfaced safely in the Resources Hub (`rel="noopener noreferrer"`).

## Data Flows

### Inbound
- **Public HTTP Form Submissions (JSON)**: Guest event registrations (name, email, seats), program inquiries (selected programs, contact info, group size, message), and contact messages. Validated server-side with schema checks and rate limiting.
- **Authenticated Editor Mutations (JSON & Multipart Form Data)**: Page/section CRUD payloads, event/program/project/resource CRUD payloads, and binary file/picture uploads. Validated for active session, strict HTML sanitization, MIME/extension allowlist, and size limits (`≤ 10 MB` images, `≤ 20 MB` files).

### Outbound
- **Rendered HTML / JSON Responses**: Public pages, live seat availability, sanitized articles, streamed file downloads (`Content-Disposition`), and served media images over HTTPS.
- **Transactional Emails (SMTP)**: Automated confirmation emails to registrants/requesters and notification emails to LetzBeWell staff.

## High-Level Constraints

- Self-hosted on the organization's own Linux VPS (no mandatory paid third-party SaaS CMS or vendor lock-in; fits comfortably within ≤ 2 vCPU / 2 GB RAM).
- Single authenticated `Editor` role (no separate Admin role); immediate live publishing (no draft workflow).
- Program shopping is strictly inquiry-only (no payment gateway or e-commerce checkout).
- English-only UI and content at initial launch.
- Preserves the prototype's *"Warm Radiant Optimism"* visual identity and responsive desktop/mobile UX.

## Key NFR Goals

- **Editor Usability (Primary Metric)**: Non-technical editors can add, edit, or delete a page section or entire page in ≤ 3 minutes with ≤ 2 clicks to start editing and explicit confirmation on all deletes.
- **Data Integrity**: Atomic database transactions guarantee `0%` event overbooking under concurrent registrations.
- **Security**: Argon2/bcrypt password hashing, `HttpOnly`/`SameSite=Lax`/`Secure` session cookies, strict CMS HTML sanitization against XSS, upload allowlists, and rate limiting.
- **Performance & Accessibility**: Mobile LCP < 2.0s, API p95 < 250ms, compiled/purged production CSS, and WCAG 2.1 AA baseline.
