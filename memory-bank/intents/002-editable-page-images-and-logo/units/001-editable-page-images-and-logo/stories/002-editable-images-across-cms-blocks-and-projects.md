---
id: 002-editable-images-across-cms-blocks-and-projects
unit: 001-editable-page-images-and-logo
intent: 002-editable-page-images-and-logo
status: complete
priority: must
created: 2026-12-03T18:40:00.000Z
assigned_bolt: 008-editable-page-images-and-logo
implemented: true
---

# Story: 002-editable-images-across-cms-blocks-and-projects

## User Story

**As an** authenticated Editor  
**I want** to upload, replace, and remove photos directly inside existing page sections (Hero, Rich Text, Feature Cards, CTA Banner, Team Members, Image Galleries) and the Edit Project modal  
**So that** I can refresh visuals on Home, About, Team, Projects, and custom pages in seconds without developer assistance  

## Acceptance Criteria

- [ ] **Given** `ImageUploadField`, **When** a photo is present and `onClear` is provided, **Then** a clear **Remove** button lets the Editor remove the image back to its default/empty state
- [ ] **Given** any existing CMS block (`hero`, `rich_text`, `feature_cards`, `cta_banner`, `team_grid`), **When** an Editor opens `SectionEditorModal`, **Then** they can upload a new photo (via `POST /api/media`), edit its alt text/caption where applicable, replace it, or remove it, with **Save Live** disabled while an upload is in progress
- [ ] **Given** existing persisted CMS sections in SQLite without image fields, **When** validated and rendered, **Then** 100% parse and render cleanly with zero breaking changes (Hero falls back to brand lockup; Team falls back to initials)
- [ ] **Given** unsafe image URLs (e.g. `javascript:alert(1)`), **When** submitted to `validateAndSanitizeBlockContent`, **Then** Zod validation rejects them cleanly
- [ ] **Given** an authenticated Editor creating or editing a Project in `ProjectsPageClient`, **When** using the Create/Edit Project modal, **Then** they can upload, replace, or clear the project cover photo directly in the form
