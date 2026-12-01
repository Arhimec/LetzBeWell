---
unit: 004-resources-and-showcase
bolt: 005-resources-and-showcase
stage: model
status: complete
updated: 2026-12-01T21:05:45Z
---

# Static Model - Resources Hub & Projects Showcase (`004-resources-and-showcase`)

## Bounded Context

**Educational Knowledge Hub & Nonprofit Projects Showcase Context**: Owns 4-format educational resources (`article`, `file`, `link`, `picture`) and filterable LetzBeWell field initiatives (`present`, `past`, `future`) with multi-photo galleries and Home featured previews. Integrates cleanly with prior decisions: **ADR-001** (`requireEditor` + `verifyCsrfOrigin`), **ADR-002** (`MediaAsset` storage, strict `kind` verification, and safe orphan cleanup), and **ADR-003** (`sanitizeRichHtml` for educational articles and `assertSafeUrl` for external links).

---

## Domain Entities

| Entity | Properties | Business Rules |
|--------|------------|----------------|
| `ResourceItem` | `id` (UUID), `type` (`ResourceType`: `'article' \| 'file' \| 'link' \| 'picture'`), `title` (1–180 chars), `summary` (1–500 chars), `tag` (1–60 chars), `badge` (0–80 chars), `author` (0–100 chars), `publishedAt` (ISO timestamp), `articleHtml` (sanitized HTML \| null), `externalUrl` (validated `https://`/`http://` URL \| null), `mediaAssetId` (UUID → `MediaAsset` \| null), `altText` (0–255 chars), `createdAt`, `updatedAt` | Discriminated by `type`: `article` requires non-empty sanitized `articleHtml`; `link` requires valid `http://`/`https://` `externalUrl`; `file` requires `mediaAssetId` with `MediaAsset.kind === 'document'` (or seeded fallback); `picture` requires `mediaAssetId` with `MediaAsset.kind === 'image'`. Deleting a `file`/`picture` resource deletes the underlying `MediaAsset` only if zero other resources/project photos still reference it. |
| `Project` | `id` (UUID), `title` (1–180 chars), `status` (`ProjectStatus`: `'present' \| 'past' \| 'future'`), `beneficiary` (1–80 chars), `location` (1–140 chars), `dateLabel` (1–80 chars), `summary` (1–2000 chars), `impact` (0–600 chars), `presetTheme` (`PresetTheme`: `'amber' \| 'mint' \| 'coral'`), `coverMediaId` (UUID → `MediaAsset` \| null), `createdAt`, `updatedAt` | `featured=true` returns the latest `present` projects for the Home showcase; if `coverMediaId` is set it must reference an `image` `MediaAsset`; deleting a `Project` cascades to `ProjectPhoto` rows and cleans up unreferenced media assets. |
| `ProjectPhoto` | `id` (UUID), `projectId` (UUID → `Project`), `mediaAssetId` (UUID → `MediaAsset`), `caption` (0–240 chars), `sortOrder` (integer ≥ 0), `createdAt` | `mediaAssetId` must reference an `image` `MediaAsset` (`kind === 'image'`); removing a photo that is currently the project's `coverMediaId` automatically promotes the next remaining gallery photo (or `null` → `presetTheme` fallback). |

---

## Value Objects

| Value Object | Properties | Constraints |
|--------------|------------|-------------|
| `ResourceType` | `'article' \| 'file' \| 'link' \| 'picture'` | Closed union matching all 4 educational hub filter tabs. |
| `ProjectStatus` | `'present' \| 'past' \| 'future'` | Closed union matching prototype project timeline filters. |
| `PresetTheme` | `'amber' \| 'mint' \| 'coral'` | Built-in offline-safe SVG cover fallback when no custom photo is uploaded. |
| `ExternalResourceUrl` | `url` (string) | Must use `https://` or `http://` only (rejects `javascript:`, `data:`, `mailto:` for external portal links). |

---

## Aggregates

| Aggregate Root | Members | Invariants |
|----------------|---------|------------|
| `ResourceItem` | `ResourceItem` | Required type-specific payload (`articleHtml`, `externalUrl`, or `mediaAssetId` matching `kind`) is always satisfied; article HTML is strictly sanitized via **ADR-003** before storage. |
| `Project` | `Project`, `ProjectPhoto[]` | Every `ProjectPhoto` and `coverMediaId` references an `image` `MediaAsset`; deleting the active cover photo never leaves a dangling cover reference (`coverMediaId` falls back to next gallery photo or `null`). |

---

## Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `ResourceCreated` / `ResourceUpdated` / `ResourceDeleted` | Editor manages educational hub | `{ resourceId, type, editorId, occurredAt }` |
| `ProjectCreated` / `ProjectUpdated` / `ProjectDeleted` | Editor manages projects | `{ projectId, status, editorId, occurredAt }` |
| `ProjectPhotoAttached` / `ProjectPhotoRemoved` | Editor manages project photo gallery | `{ projectId, photoId, mediaAssetId, editorId, occurredAt }` |

---

## Domain Services

| Service | Operations | Dependencies |
|---------|------------|--------------|
| `ResourceService` | `listResources(type?)`, `getResourceById(id)`, `createResource(input)`, `updateResource(id, input)`, `deleteResource(id)`, `seedInitialResources()` | `ResourceRepository`, `MediaService` (`001-auth-and-media`), `sanitizeRichHtml` (`002-page-cms`) |
| `ProjectService` | `listProjects(status?, featured?)`, `getProjectById(id)`, `createProject(input)`, `updateProject(id, input)`, `deleteProject(id)`, `attachPhoto(projectId, input)`, `removePhoto(projectId, photoId)`, `seedInitialProjects()` | `ProjectRepository`, `ProjectPhotoRepository`, `MediaService` (`001-auth-and-media`) |

---

## Repository Interfaces

| Repository | Entity | Methods |
|------------|--------|---------|
| `ResourceRepository` | `ResourceItem` | `findAll(type?)`, `findById(id)`, `countAll()`, `countByMediaAssetId(mediaId)`, `create(item)`, `update(id, patch)`, `deleteById(id)` |
| `ProjectRepository` | `Project` | `findAll(status?, featuredLimit?)`, `findById(id)`, `countAll()`, `countByCoverMediaId(mediaId)`, `create(project)`, `update(id, patch)`, `deleteById(id)` |
| `ProjectPhotoRepository` | `ProjectPhoto` | `findByProjectId(projectId)`, `findById(id)`, `countByMediaAssetId(mediaId)`, `create(photo)`, `deleteById(id)` |

---

## Ubiquitous Language

| Term | Definition |
|------|------------|
| **Educational Resource** | A visitor-accessible learning asset in one of four formats: full `article`, downloadable `file` (PDF/DOCX), curated external `link`, or visual `picture`. |
| **Safe Orphan Cleanup** | Deleting an underlying `MediaAsset` file from VPS disk only when zero `resources`, `projects.cover_media_id`, and `project_photos` rows still reference it. |
| **Cover Fallback** | When a project has no custom uploaded cover photo (or its cover photo is removed), the UI renders its chosen illustrated `presetTheme` (`amber`, `mint`, or `coral`). |
