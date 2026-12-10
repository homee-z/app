#!/usr/bin/env bash
# Sauvegarde 3-2-1 de la base et des fichiers uploadés.
#   3 copies   : la production, une archive sur le VPS, une archive externe
#   2 supports : le disque du VPS et un stockage objet (S3)
#   1 hors site : chez un autre hébergeur, chiffrée
#
#   ./deploy/backup.sh           sauvegarde complète (c'est ce que lance le cron)
#   ./deploy/backup.sh --local   sans l'envoi externe
set -euo pipefail
cd "$(dirname "$0")/.."
source deploy/backup-common.sh

KEEP_LOCAL=7        # nombre d'archives gardées sur le VPS
KEEP_OFFSITE=30d    # durée de conservation à l'extérieur

MODE="${1:-}"
case "$MODE" in "" | --local) ;; *) die "usage : $0 [--local]" ;; esac

WORK=""
# Prévient Uptime Kuma (sonde Push) du résultat. Sans nouvelle de nous, Kuma alerte tout seul.
finish() {
  local code=$? url status=up msg=OK
  [ -z "$WORK" ] || rm -rf "$WORK"
  [ "$code" -eq 0 ] || { status=down; msg="Echec de la sauvegarde"; log "ÉCHEC (code $code)"; }
  url="$(env_value BACKUP_KUMA_PUSH_URL)"
  if [ "$MODE" != --local ] && [ -n "$url" ]; then
    curl -fsS -m 20 --retry 3 -G "${url%%\?*}" --data-urlencode "status=$status" --data-urlencode "msg=$msg" >/dev/null ||
      log "ATTENTION : Uptime Kuma injoignable"
  fi
  exit "$code"
}
trap finish EXIT

exec 9>"$BACKUP_DIR/.lock"
flock -n 9 || die "une sauvegarde est déjà en cours"

NAME="homeez-$(date +%Y%m%d-%H%M%S).tar"
ARCHIVE="$BACKUP_DIR/$NAME"
WORK="$(mktemp -d "$BACKUP_DIR/.work.XXXXXX")"

log "Base de données"
in_postgres 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner' >"$WORK/db.dump"
in_postgres 'pg_restore --list >/dev/null' <"$WORK/db.dump" || die "le dump de la base est illisible"

log "Fichiers uploadés"
# Sans ce contrôle, docker créerait un volume vide si le nom était faux, et on sauvegarderait du vide.
docker volume inspect "$UPLOADS_VOLUME" >/dev/null || die "volume $UPLOADS_VOLUME introuvable"
docker run --rm --network none --entrypoint tar -v "$UPLOADS_VOLUME:/data:ro" "$PG_IMAGE" \
  -C /data -czf - . >"$WORK/uploads.tar.gz"
gzip -t "$WORK/uploads.tar.gz"

# Le .env contient TWO_FACTOR_ENCRYPTION_KEY : sans elle, la 2FA des utilisateurs est perdue.
cp .env "$WORK/env"

tar -C "$WORK" -cf "$WORK/$NAME" db.dump uploads.tar.gz env
mv "$WORK/$NAME" "$ARCHIVE"
log "Archive locale : $NAME ($(du -h "$ARCHIVE" | cut -f1))"

if [ "$MODE" != --local ]; then
  log "Envoi hors site (chiffré)"
  load_offsite
  offsite rcat "secure:$NAME" <"$ARCHIVE"

  # On relit la copie distante pour être sûr qu'elle se déchiffre et qu'elle est identique.
  local_sum="$(sha256sum <"$ARCHIVE")"
  remote_sum="$(offsite cat "secure:$NAME" | sha256sum)"
  [ "$local_sum" = "$remote_sum" ] || die "la copie externe diffère de l'archive locale"

  offsite delete secure: --min-age "$KEEP_OFFSITE" --include 'homeez-*.tar'
fi

# Rotation locale : seulement une fois la nouvelle sauvegarde réussie.
ls -1 "$BACKUP_DIR"/homeez-*.tar | sort -r | tail -n +$((KEEP_LOCAL + 1)) | xargs -r rm -f --

log "Sauvegarde terminée"
