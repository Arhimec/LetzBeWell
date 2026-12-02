#!/usr/bin/env bash
set -euo pipefail

# Deploy LetzBeWell Web Platform to Google Cloud Run (Lightweight Serverless:
# GCSBlobStore for uploads + Litestream SQLite replication + max-instances=1).
#
# Usage:
#   PROJECT_ID="your-gcp-project" \
#   GCS_BUCKET="your-unique-letzbewell-bucket" \
#   INITIAL_EDITOR_EMAIL="editor@letzbewell.lu" \
#   INITIAL_EDITOR_PASSWORD="ChangeMeStrong2026!" \
#   ./scripts/deploy-cloud-run.sh

PROJECT_ID="${PROJECT_ID:?Set PROJECT_ID to your Google Cloud project ID}"
REGION="${REGION:-europe-west1}"
SERVICE_NAME="${SERVICE_NAME:-letzbewell-web}"
GCS_BUCKET="${GCS_BUCKET:-${PROJECT_ID}-letzbewell-data}"
INITIAL_EDITOR_EMAIL="${INITIAL_EDITOR_EMAIL:-}"
INITIAL_EDITOR_PASSWORD="${INITIAL_EDITOR_PASSWORD:-}"
INITIAL_EDITOR_NAME="${INITIAL_EDITOR_NAME:-LetzBeWell Editor}"
APP_URL="${APP_URL:-}"

echo "==> Targeting GCP project: ${PROJECT_ID} (region: ${REGION}, service: ${SERVICE_NAME})"

gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  storage.googleapis.com \
  --project="${PROJECT_ID}"

if ! gcloud storage buckets describe "gs://${GCS_BUCKET}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  echo "==> Creating private GCS bucket gs://${GCS_BUCKET} in ${REGION}..."
  gcloud storage buckets create "gs://${GCS_BUCKET}" \
    --project="${PROJECT_ID}" \
    --location="${REGION}" \
    --uniform-bucket-level-access \
    --public-access-prevention
else
  echo "==> Reusing existing GCS bucket gs://${GCS_BUCKET}"
fi

PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
RUNTIME_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

echo "==> Ensuring Cloud Run runtime service account (${RUNTIME_SA}) has objectAdmin on gs://${GCS_BUCKET}..."
gcloud storage buckets add-iam-policy-binding "gs://${GCS_BUCKET}" \
  --member="serviceAccount:${RUNTIME_SA}" \
  --role="roles/storage.objectAdmin" \
  --project="${PROJECT_ID}" >/dev/null

ENV_VARS="GCS_BUCKET=${GCS_BUCKET},GCS_MEDIA_PREFIX=uploads,TRUST_PROXY=true,COOKIE_SECURE=true,DATABASE_PATH=/tmp/data/letzbewell.db"
if [[ -n "${APP_URL}" ]]; then
  ENV_VARS="${ENV_VARS},APP_URL=${APP_URL}"
fi
if [[ -n "${INITIAL_EDITOR_EMAIL}" && -n "${INITIAL_EDITOR_PASSWORD}" ]]; then
  ENV_VARS="${ENV_VARS},INITIAL_EDITOR_EMAIL=${INITIAL_EDITOR_EMAIL},INITIAL_EDITOR_PASSWORD=${INITIAL_EDITOR_PASSWORD},INITIAL_EDITOR_NAME=${INITIAL_EDITOR_NAME}"
fi

echo "==> Building and deploying ${SERVICE_NAME} to Cloud Run (max-instances=1)..."
gcloud run deploy "${SERVICE_NAME}" \
  --quiet \
  --source . \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --allow-unauthenticated \
  --memory=1Gi \
  --cpu=1 \
  --cpu-boost \
  --concurrency=80 \
  --min-instances=0 \
  --max-instances=1 \
  --timeout=60 \
  --set-env-vars="${ENV_VARS}"

SERVICE_URL="$(gcloud run services describe "${SERVICE_NAME}" --project="${PROJECT_ID}" --region="${REGION}" --format='value(status.url)')"
echo ""
echo "✅ Deployed successfully!"
echo "   Service URL: ${SERVICE_URL}"
echo "   Health Check: ${SERVICE_URL}/api/health"
echo ""
echo "Tip: Set APP_URL=${SERVICE_URL} (or your custom domain https://letzbewell.lu) and configure SMTP_* secrets in Cloud Run."
