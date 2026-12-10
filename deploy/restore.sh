#!/usr/bin/env bash
# Restauration d'une sauvegarde créée par backup.sh.
#   ./deploy/restore.sh --list            archives disponibles (VPS et hors site)
#   ./deploy/restore.sh --fetch <nom>     rapatrie une archive externe dans backups/
#   ./deploy/restore.sh --test <nom>      vérifie qu'elle se restaure, sans toucher à la production
#   ./deploy/restore.sh <nom>             REMPLACE la base et les fichiers de production
set -euo pipefail
cd "$(dirname "$0")/.."
source deploy/backup-common.sh

usage() { sed -n '3,6s/^# *//p' "$0"; exit 1; }

WORK=""
TEST_CONTAINER=""
cleanup() {
  [ -z "$TEST_CONTAINER" ] || docker rm -fv "$TEST_CONTAINER" >/dev/null 2>&1 || true
  [ -z "$WORK" ] || rm -rf "$WORK"
}
trap cleanup EXIT

# Vérifie le nom (avec ou sans chemin) et le renvoie seul.
archive_name() {
  local name="${1##*/}"
  [[ "$name" =~ ^homeez-[0-9]{8}-[0-9]{6}\.tar$ ]] || die "nom d'archive invalide : $1"
  echo "$name"
}

unpack() {
  local name
  name="$(archive_name "$1")"
  [ -f "$BACKUP_DIR/$name" ] || die "$name absente de backups/ (voir --list et --fetch)"
  WORK="$(mktemp -d "$BACKUP_DIR/.work.XXXXXX")"
  tar -C "$WORK" -xf "$BACKUP_DIR/$name"
  gzip -t "$WORK/uploads.tar.gz"
}

test_restore() {
  unpack "$1"
  TEST_CONTAINER="homeez-restore-test-$$"
  docker run -d --name "$TEST_CONTAINER" --network none -e POSTGRES_PASSWORD=test "$PG_IMAGE" >/dev/null
  # Par TCP : pendant son initialisation, Postgres n'écoute que sur le socket local.
  for _ in $(seq 30); do
    docker exec "$TEST_CONTAINER" pg_isready -q -h 127.0.0.1 -U postgres && break
    sleep 1
  done
  docker exec -i "$TEST_CONTAINER" pg_restore -U postgres -d postgres --no-owner --exit-on-error <"$WORK/db.dump"
  local tables files
  tables="$(docker exec "$TEST_CONTAINER" psql -U postgres -Atc \
    "select count(*) from information_schema.tables where table_schema = 'public'")"
  files="$(tar -tzf "$WORK/uploads.tar.gz" | grep -vc '/$' || true)"
  [ "$tables" -gt 0 ] || die "aucune table dans la sauvegarde"
  log "Test réussi : $tables tables et $files fichiers restaurables"
}

restore() {
  unpack "$1"
  echo "La base et les fichiers de PRODUCTION vont être remplacés par $(archive_name "$1")."
  echo "Tout ce qui a été créé depuis sera perdu."
  read -rp "Taper RESTAURER pour confirmer : " answer
  [ "$answer" = RESTAURER ] || die "annulé"

  log "Arrêt du back et sauvegarde de l'état actuel"
  "${COMPOSE[@]}" stop back
  ./deploy/backup.sh --local || die "sauvegarde impossible, rien n'a été modifié (relancer : docker compose -f compose.prod.yml start back)"

  log "Restauration de la base (à côté de l'actuelle, échangée seulement si tout réussit)"
  in_postgres 'dropdb -U "$POSTGRES_USER" --if-exists "${POSTGRES_DB}_restore" && createdb -U "$POSTGRES_USER" "${POSTGRES_DB}_restore"'
  in_postgres 'pg_restore -U "$POSTGRES_USER" -d "${POSTGRES_DB}_restore" --no-owner --exit-on-error' <"$WORK/db.dump" ||
    die "restauration impossible, la base actuelle est intacte (relancer : docker compose -f compose.prod.yml start back)"
  in_postgres 'dropdb -U "$POSTGRES_USER" --maintenance-db=postgres --force "$POSTGRES_DB" &&
    psql -U "$POSTGRES_USER" -d postgres -qc "ALTER DATABASE \"${POSTGRES_DB}_restore\" RENAME TO \"$POSTGRES_DB\""'

  log "Restauration des fichiers uploadés"
  docker run --rm -i --network none --entrypoint sh -v "$UPLOADS_VOLUME:/data" "$PG_IMAGE" \
    -c 'find /data -mindepth 1 -delete && tar -C /data -xzf -' <"$WORK/uploads.tar.gz"

  "${COMPOSE[@]}" start back
  log "Restauration terminée. Le .env n'est pas modifié (copie dans l'archive, fichier « env »)."
}

case "${1:-}" in
  --list)
    echo "Sur le VPS :"
    ls -1 "$BACKUP_DIR" | grep '^homeez-.*\.tar$' || echo "  (aucune)"
    echo "Hors site :"
    load_offsite
    offsite lsf secure: --include 'homeez-*.tar'
    ;;
  --fetch)
    [ $# -eq 2 ] || usage
    name="$(archive_name "$2")"
    load_offsite
    WORK="$(mktemp -d "$BACKUP_DIR/.work.XXXXXX")"
    offsite cat "secure:$name" >"$WORK/$name"
    [ -s "$WORK/$name" ] || die "$name introuvable hors site"
    mv "$WORK/$name" "$BACKUP_DIR/$name"
    log "Archive rapatriée : backups/$name"
    ;;
  --test)
    [ $# -eq 2 ] || usage
    test_restore "$2"
    ;;
  homeez-* | */homeez-*)
    [ $# -eq 1 ] || usage
    restore "$1"
    ;;
  *) usage ;;
esac
