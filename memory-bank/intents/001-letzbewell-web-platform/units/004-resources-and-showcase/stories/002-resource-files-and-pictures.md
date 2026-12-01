---
id: 002-resource-files-and-pictures
unit: 004-resources-and-showcase
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 005-resources-and-showcase
implemented: true
---

# Story: 002-resource-files-and-pictures

## User Story

**As an** Editor  
**I want** to publish downloadable educational files (PDF/DOCX) and educational pictures backed by persistent VPS media storage  
**So that** visitors can download real toolkits and inspect visual guides  

## Acceptance Criteria

- [ ] **Given** an authenticated Editor creates a `file` resource linked to a valid document `media_asset_id`, **When** saved, **Then** `GET /api/resources?type=file` exposes its real download URL, human-readable file size, and filename
- [ ] **Given** an authenticated Editor creates a `picture` resource linked to a valid image `media_asset_id` with caption/alt text, **When** saved, **Then** `GET /api/resources?type=picture` exposes its image URL, alt text, and summary
- [ ] **Given** an Editor updates or deletes a `file` or `picture` resource, **When** completed, **Then** the resource updates/deletes cleanly and orphaned media assets are cleaned up safely
- [ ] **Given** a `file` resource referencing an image asset (or vice versa), **When** created, **Then** the API validates `media_asset.kind` matches the resource type (`document` for `file`, `image` for `picture`) and returns HTTP `400` on mismatch

## Technical Notes

- Integrates directly with `MediaAsset` endpoints from `001-auth-and-media`.

## Dependencies

### Requires
- `001-auth-and-media` (`003-media-upload-and-storage`)
- `001-resource-articles-and-links`

### Enables
- `006-resources-projects-and-contact-ui` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| `media_asset_id` does not exist | Rejected with HTTP `400` |
| Multiple resources sharing the same `media_asset_id` | Orphan cleanup only deletes media file when zero references remain |

## Out of Scope

- In-browser PDF editing or OCR indexing
