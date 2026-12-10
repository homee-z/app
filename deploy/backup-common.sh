#!/usr/bin/env bash
# Fonctions partagées par backup.sh et restore.sh (à ne pas lancer directement).

COMPOSE=(docker compose -f compose.prod.yml)
BACKUP_DIR="$PWD/backups"
UPLOADS_VOLUME=homeez_uploads
# Image déjà présente sur le VPS : utilisée pour lire les volumes et tester les sauvegardes.
PG_IMAGE=postgres:16-alpine
RCLONE_IMAGE=rclone/rclone:1

umask 077
mkdir -p "$BACKUP_DIR"

log() { echo "[$(date '+%F %T')] $*"; }
die() { log "ERREUR : $*" >&2; exit 1; }

# Lit une variable du .env sans l'exécuter.
env_value() {
  sed -n "s/^$1=//p" .env | tail -n 1 | tr -d '\r' | sed -E "s/^([\"'])(.*)\1$/\2/"
}

# Commande dans le conteneur Postgres (POSTGRES_USER et POSTGRES_DB y sont déjà définis).
in_postgres() { "${COMPOSE[@]}" exec -T postgres sh -c "$1"; }

# Prépare l'accès au stockage externe. Le remote « secure: » chiffre tout avant l'envoi.
load_offsite() {
  local name
  for name in BACKUP_S3_ENDPOINT BACKUP_S3_REGION BACKUP_S3_BUCKET BACKUP_S3_KEY_ID BACKUP_S3_SECRET BACKUP_PASSPHRASE; do
    [ -n "$(env_value "$name")" ] || die "$name manquant dans .env"
  done

  export RCLONE_CONFIG=/dev/null
  export RCLONE_CONFIG_OFFSITE_TYPE=s3
  export RCLONE_CONFIG_OFFSITE_PROVIDER=Other
  export RCLONE_CONFIG_OFFSITE_NO_CHECK_BUCKET=true
  export RCLONE_CONFIG_SECURE_TYPE=crypt
  export RCLONE_CONFIG_SECURE_FILENAME_ENCRYPTION=off
  export RCLONE_CONFIG_SECURE_DIRECTORY_NAME_ENCRYPTION=false

  RCLONE_CONFIG_OFFSITE_ENDPOINT="$(env_value BACKUP_S3_ENDPOINT)"
  RCLONE_CONFIG_OFFSITE_REGION="$(env_value BACKUP_S3_REGION)"
  RCLONE_CONFIG_OFFSITE_ACCESS_KEY_ID="$(env_value BACKUP_S3_KEY_ID)"
  RCLONE_CONFIG_OFFSITE_SECRET_ACCESS_KEY="$(env_value BACKUP_S3_SECRET)"
  RCLONE_CONFIG_SECURE_REMOTE="offsite:$(env_value BACKUP_S3_BUCKET)"
  RCLONE_CONFIG_SECURE_PASSWORD="$(env_value BACKUP_PASSPHRASE | tr -d '\n' | docker run --rm -i "$RCLONE_IMAGE" obscure -)"
  export RCLONE_CONFIG_OFFSITE_ENDPOINT RCLONE_CONFIG_OFFSITE_REGION RCLONE_CONFIG_OFFSITE_ACCESS_KEY_ID \
    RCLONE_CONFIG_OFFSITE_SECRET_ACCESS_KEY RCLONE_CONFIG_SECURE_REMOTE RCLONE_CONFIG_SECURE_PASSWORD
}

# rclone dans Docker : rien à installer sur le VPS. Les secrets passent par l'environnement.
offsite() {
  local name args=()
  for name in $(compgen -e RCLONE_); do args+=(-e "$name"); done
  docker run --rm -i "${args[@]}" "$RCLONE_IMAGE" "$@"
}
