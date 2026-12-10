#!/bin/bash
# Usage: ./scripts/restore.sh infotute-20261206T000000Z.archive.gz
# Restores into the running compose stack. WARNING: --drop replaces existing collections.
set -euo pipefail
f="${1:?backup file name required (see: docker compose exec backup ls /backups)}"
set -a; source .env; set +a
read -r -p "Restore $f and DROP current infotute data? type YES: " c
[ "$c" = "YES" ] || { echo aborted; exit 1; }
docker compose exec -T backup mongorestore --host mongo -u "$MONGO_ROOT_USER" -p "$MONGO_ROOT_PASSWORD" \
  --authenticationDatabase admin --gzip --archive="/backups/$f" --drop --nsInclude='infotute.*'
