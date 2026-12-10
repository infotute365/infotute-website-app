#!/bin/bash
# Daily mongodump into /backups, pruned after BACKUP_RETENTION_DAYS.
set -u
while true; do
  ts=$(date -u +%Y%m%dT%H%M%SZ)
  if mongodump --host mongo -u "$MONGO_ROOT_USER" -p "$MONGO_ROOT_PASSWORD" --authenticationDatabase admin \
      --db infotute --gzip --archive="/backups/infotute-$ts.archive.gz"; then
    echo "backup ok: infotute-$ts.archive.gz"
  else
    echo "backup FAILED at $ts" >&2
  fi
  find /backups -name 'infotute-*.archive.gz' -mtime +"${BACKUP_RETENTION_DAYS:-14}" -delete
  sleep 86400
done
