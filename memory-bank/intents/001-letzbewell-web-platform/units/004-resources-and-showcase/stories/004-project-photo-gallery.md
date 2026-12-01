---
id: 004-project-photo-gallery
unit: 004-resources-and-showcase
intent: 001-letzbewell-web-platform
status: complete
priority: should
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 005-resources-and-showcase
implemented: true
---

# Story: 004-project-photo-gallery

## User Story

**As an** Editor  
**I want** to attach multiple photos to a project, choose its cover image, and remove gallery photos  
**So that** each project tells a rich visual story without hitting browser storage limits  

## Acceptance Criteria

- [ ] **Given** an authenticated Editor attaches an uploaded image `media_asset_id` to a project via `POST /api/projects/:id/photos`, **When** saved, **Then** the photo is added to the project's ordered gallery and returned in `GET /api/projects/:id`
- [ ] **Given** an Editor sets a gallery photo as cover (`PATCH /api/projects/:id`), **When** saved, **Then** `cover_media_id` updates immediately across project cards and Home featured cards
- [ ] **Given** an Editor removes a photo (`DELETE /api/projects/:id/photos/:photoId`), **When** executed, **Then** the gallery entry is deleted and if it was the cover image, the project falls back cleanly to the next gallery photo or `preset_theme`

## Technical Notes

- Replaces the prototype's `localStorage` base64 photo approach with persistent VPS media references.

## Dependencies

### Requires
- `001-auth-and-media` (`003-media-upload-and-storage`)
- `003-projects-showcase-crud`

### Enables
- Project gallery lightbox in `006-resources-projects-and-contact-ui`

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Attaching a PDF document asset to a project photo gallery | Rejected with HTTP `400` (`kind` must be `image`) |

## Out of Scope

- Video transcoding or streaming
