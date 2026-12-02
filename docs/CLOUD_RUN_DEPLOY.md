# Deploying LetzBeWell on Google Cloud Run (Lightweight Serverless)

LetzBeWell runs cleanly on **Google Cloud Run** (`europe-west1`, Belgium — closest GCP region to Luxembourg) at near-zero idle cost while preserving full SQLite reliability and persistent uploaded files.

## Architecture Overview

- **Compute**: Cloud Run (`max-instances=1`, `1 vCPU`, `1 GiB RAM`, `--cpu-boost`, `concurrency=80`, automatic HTTPS).
- **Database Persistence**: SQLite (WAL mode) runs locally at `/tmp/data/letzbewell.db` for sub-millisecond reads/writes and atomic 0%-overbooking RSVPs, while **Litestream** continuously replicates WAL changes every 2 seconds to `gs://<GCS_BUCKET>/db/letzbewell.db` (7-day point-in-time retention) and restores automatically on cold starts.
- **Media Storage**: When `GCS_BUCKET` is set, `GcsBlobStore` stores all uploaded images (JPEG/PNG/WebP) and educational documents (PDF/DOCX) directly in `gs://<GCS_BUCKET>/uploads/` via Cloud Run's default service account (no service-account key files needed).
- **Health Probe**: `GET /api/health` verifies SQLite connectivity and returns `{ "status": "ok", "storage": "gcs" }`.

> **Important**: Always keep `--max-instances=1` while using SQLite + Litestream so only a single writer owns the SQLite file at any time.

## Prerequisites

1. A Google Cloud project with billing enabled (`gcloud auth login`).
2. `gcloud` CLI installed locally.

## One-Command Deployment

```bash
PROJECT_ID="your-gcp-project-id" \
GCS_BUCKET="your-unique-letzbewell-bucket" \
INITIAL_EDITOR_EMAIL="editor@letzbewell.lu" \
INITIAL_EDITOR_PASSWORD="ReplaceWithStrongPassword2026!" \
INITIAL_EDITOR_NAME="Claire Meyers-Schmit" \
./scripts/deploy-cloud-run.sh
```

After the first boot creates the initial Editor account in SQLite, you can remove `INITIAL_EDITOR_PASSWORD` from the Cloud Run service environment variables (or store it in **Secret Manager**).

## Configuring SMTP Emails (Optional, Recommended for Production)

Update the deployed Cloud Run service with your nonprofit SMTP credentials (or Secret Manager bindings):

```bash
gcloud run services update letzbewell-web \
  --project="your-gcp-project-id" \
  --region="europe-west1" \
  --update-env-vars="APP_URL=https://letzbewell.lu,SMTP_HOST=smtp.example.lu,SMTP_PORT=587,SMTP_USER=hello@letzbewell.lu,SMTP_FROM=LetzBeWell Luxembourg <hello@letzbewell.lu>,ORG_NOTIFICATION_EMAIL=hello@letzbewell.lu" \
  --update-secrets="SMTP_PASS=letzbewell-smtp-pass:latest"
```

## Mapping Your Custom Domain (`letzbewell.lu`)

1. In Google Cloud Console → **Cloud Run** → **Manage Custom Domains** → **Add Mapping**.
2. Select `letzbewell-web` in `europe-west1`, enter `letzbewell.lu` (and `www.letzbewell.lu`), and add the displayed DNS records at your registrar.
3. Google Cloud Run provisions and renews TLS certificates automatically.

## Point-in-Time Database Restore (Disaster Recovery)

Litestream retains 7 days of continuous WAL snapshots in `gs://<GCS_BUCKET>/db/letzbewell.db`. To inspect or restore a snapshot locally:

```bash
GCS_BUCKET="your-unique-letzbewell-bucket" \
DATABASE_PATH="./recovered.db" \
litestream restore -config ./litestream.yml -timestamp 2026-12-01T12:00:00Z ./recovered.db
```
