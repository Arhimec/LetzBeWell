#!/bin/sh
set -eu

export DATA_DIR="${DATA_DIR:-/tmp/data}"
export DATABASE_PATH="${DATABASE_PATH:-${DATA_DIR}/letzbewell.db}"
export UPLOAD_DIR="${UPLOAD_DIR:-${DATA_DIR}/uploads}"

mkdir -p "$(dirname "$DATABASE_PATH")" "$UPLOAD_DIR"

if [ -n "${GCS_BUCKET:-}" ]; then
  echo "[startup] Restoring SQLite database from gs://${GCS_BUCKET}/db/letzbewell.db (if replica exists)..."
  litestream restore -if-db-not-exists -if-replica-exists -config /app/litestream.yml "$DATABASE_PATH"

  echo "[startup] Starting Next.js under Litestream continuous replication..."
  exec litestream replicate -config /app/litestream.yml -exec "node server.js"
else
  echo "[startup] GCS_BUCKET not set — starting Next.js with local SQLite and local uploads..."
  exec node server.js
fi
