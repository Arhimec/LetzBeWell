---
id: 006-resources-projects-and-contact-ui
unit: 005-letzbewell-web-platform-ui
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:36:00.000Z
assigned_bolt: 007-letzbewell-web-platform-ui
implemented: true
---

# Story: 006-resources-projects-and-contact-ui

## User Story

**As a** public visitor or Editor  
**I want** working interfaces for the Educational Resources Hub (articles, downloadable files, links, pictures), the Projects Showcase with photo galleries, and the Contact page  
**So that** visitors can educate themselves and reach out while Editors manage every item effortlessly  

## Acceptance Criteria

- [ ] **Given** a visitor opens `/resources`, **When** filtering by `All`, `Articles`, `Files`, `Links`, or `Pictures`, **Then** Articles open a clean accessible reader modal/page displaying sanitized content, Files trigger real browser downloads of uploaded PDFs/docs, Links open safely in a new tab, and Pictures open a full-screen lightbox with alt text
- [ ] **Given** an authenticated Editor is on `/resources`, **When** logged in, **Then** they can Add, Edit, or Delete any Article, File (with real file upload), Link, or Picture (with real image upload) with delete confirmation
- [ ] **Given** a visitor opens `/projects`, **When** filtering by `All`, `Present`, `Past`, or `Future` and clicking a project, **Then** the project detail view shows its multi-photo gallery and impact note; authenticated Editors can add/edit/delete projects and upload or remove gallery photos
- [ ] **Given** a visitor opens `/contact`, **When** submitting the contact form, **Then** `POST /api/contact` persists the message, triggers email notification, and shows the confirmation card with a working `Send Another Message` reset; authenticated Editors can view received contact messages in an Inbox drawer

## Technical Notes

- Wire the Home page "Featured Active Initiatives" preview cards to real `GET /api/projects?featured=true` data.
- Render all user-managed fields via safe React/framework text escaping (and server-sanitized HTML only where rich text is expected).

## Dependencies

### Requires
- `001-design-system-and-adaptive-shell`
- `003-events-and-programs` (`006-contact-message-submission`)
- `004-resources-and-showcase` (`001-resource-articles-and-links`, `002-resource-files-and-pictures`, `003-projects-showcase-crud`, `004-project-photo-gallery`)

### Enables
- Complete feature parity + production upgrades from prototype

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Resource title contains quotes or special characters (`O'Connor's Guide`) | Renders and downloads cleanly without JS/HTML breakage |
| Project has no uploaded photos | Displays its chosen illustrated SVG theme cover cleanly |

## Out of Scope

- Visitor comments or ratings on resources/projects
