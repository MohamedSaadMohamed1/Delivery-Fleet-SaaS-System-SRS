#!/usr/bin/env bash
# ==============================================================================
# Asateel Fleet ERP — Automated Daily Encrypted Backup (PostgreSQL 16 + MinIO)
# Schedule via cron: 0 2 * * * /opt/asateel/scripts/backup-production.sh
# ==============================================================================
set -euo pipefail

BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/asateel}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
PG_CONTAINER="${PG_CONTAINER:-asateel-postgres}"
PG_USER="${PG_USER:-asateel_admin}"
PG_DB="${PG_DB:-asateel_erp}"
BACKUP_PASSPHRASE="${BACKUP_PASSPHRASE:-}"

mkdir -p "${BACKUP_ROOT}/postgres" "${BACKUP_ROOT}/minio"

echo "[Asateel Backup] Starting PostgreSQL dump (${STAMP})..."
DUMP_FILE="${BACKUP_ROOT}/postgres/asateel_erp_${STAMP}.sql.gz"
docker exec "${PG_CONTAINER}" pg_dump -U "${PG_USER}" -d "${PG_DB}" --clean --if-exists | gzip -9 > "${DUMP_FILE}"

if [[ -n "${BACKUP_PASSPHRASE}" ]]; then
  openssl enc -aes-256-cbc -pbkdf2 -salt -in "${DUMP_FILE}" -out "${DUMP_FILE}.enc" -pass "pass:${BACKUP_PASSPHRASE}"
  rm -f "${DUMP_FILE}"
  DUMP_FILE="${DUMP_FILE}.enc"
fi
echo "[Asateel Backup] PostgreSQL backup ready: ${DUMP_FILE}"

if command -v mc >/dev/null 2>&1; then
  echo "[Asateel Backup] Mirroring MinIO private bucket..."
  mc mirror --overwrite "asateel/${S3_BUCKET:-asateel-private-docs}" "${BACKUP_ROOT}/minio/${STAMP}"
fi

# Off-site S3/R2 replication (optional)
if [[ -n "${OFFSITE_S3_URI:-}" ]] && command -v aws >/dev/null 2>&1; then
  aws s3 cp "${DUMP_FILE}" "${OFFSITE_S3_URI}/postgres/"
fi

# Prune backups older than RETENTION_DAYS
find "${BACKUP_ROOT}/postgres" -type f -mtime "+${RETENTION_DAYS}" -delete
echo "[Asateel Backup] Completed successfully (retention=${RETENTION_DAYS}d)."
