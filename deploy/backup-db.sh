#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/var/backups/chatbot"
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M")
mkdir -p "$BACKUP_DIR"

mysqldump -u "${DB_USERNAME:-root}" -p"${DB_PASSWORD:-}" "${DB_DATABASE:-chatbot_saas}" \
  | gzip > "${BACKUP_DIR}/chatbot_saas_${TIMESTAMP}.sql.gz"

# Keep last 14 days of backups
find "$BACKUP_DIR" -name "*.sql.gz" -type f -mtime +14 -delete
echo "Backup saved: ${BACKUP_DIR}/chatbot_saas_${TIMESTAMP}.sql.gz"
