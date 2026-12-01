---
bolt: 001-auth-and-media
created: 2026-12-01T19:58:30Z
status: accepted
superseded_by: null
---

# ADR-002: Local VPS Disk Volume Media Storage with Magic-Byte Inspection

## Context

Editors must upload raster images (for CMS sections, educational pictures, and project photo galleries) and downloadable documents (PDF/DOCX toolkits for the Resources Hub) without developer help or browser `localStorage` size limits. The application runs self-hosted on a single Linux VPS (≤ 2 vCPU / 2 GB RAM) where operational simplicity, predictable backups, and protection against malicious uploads (stored XSS via SVG/HTML or spoofed file extensions) are critical.

## Decision

Store uploaded binary media files as UUID-named files on a mounted VPS persistent filesystem volume (`UPLOAD_DIR`) outside executable application directories, track metadata in the `media_assets` SQLite table, enforce magic-byte signature verification (restricting images to `JPEG`/`PNG`/`WebP` ≤ 10 MB and documents to `PDF`/`DOCX` ≤ 20 MB), and stream files through `/api/media/[id]` with `X-Content-Type-Options: nosniff` and safe `Content-Disposition` headers.

## Rationale

Separating binary blobs onto `UPLOAD_DIR` keeps the SQLite database file small and fast while avoiding external cloud storage accounts (S3/GCS) or running a separate MinIO container on a low-RAM VPS. Magic-byte verification and excluding user-uploaded SVGs neutralize the highest-risk upload attack vectors.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| SQLite BLOB columns | Single file holds DB + media | Bloats DB file rapidly, degrades WAL checkpoint/vacuum speed and memory usage | Large PDFs/photos hurt SQLite performance and increase lock contention |
| Cloud Object Storage (AWS S3 / R2) | Scales infinitely, CDN integration | External cloud billing/keys, breaks self-contained VPS hosting model | Overkill for a single nonprofit VPS; can be swapped behind `BlobStore` interface later if needed |
| Self-hosted MinIO container | S3-compatible API on VPS | Extra 256–512 MB RAM overhead and credential/bucket maintenance | Unnecessary operational footprint inside a ≤ 2 GB RAM VPS |

## Consequences

### Positive
- Zero extra infrastructure services or cloud storage bills; simple backups (`DATA_DIR` + `UPLOAD_DIR`).
- Strong upload security via magic-byte checks, UUID paths, and `Content-Disposition: attachment` for documents.
- `BlobStore` repository interface allows migrating to S3/R2 in the future without touching domain logic.

### Negative
- Single-node persistence: horizontal multi-node scaling would later require shared network storage or swapping `BlobStore` to S3.
- VPS operator must ensure `UPLOAD_DIR` is mounted on persistent storage outside ephemeral container layers.

### Risks
- **Orphaned files on failed DB write**: Mitigated by unlinking the written blob in the error handler if `MediaAssetRepository.create()` fails.
- **Disk exhaustion from abuse**: Mitigated by requiring authenticated `Editor` sessions, per-IP upload rate limits (`30 / 15m`), and strict per-file size caps (`10 MB` images, `20 MB` docs).

## Related

- **Stories**: `003-media-upload-and-storage`
- **Standards**: [data-stack.md](file:///Users/vladimirvechiu/Antigravity/LetzBeWell/memory-bank/standards/data-stack.md)
- **Previous ADRs**: ADR-001
