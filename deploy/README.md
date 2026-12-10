# Mise en production (VPS)

Architecture : un VPS avec Docker. `compose.prod.yml` lance `nginx` (HTTPS, ports 80/443), `front` (Next.js), `back` (NestJS), `postgres` et la supervision (`uptime-kuma`, `docker-proxy`). Seul nginx est exposé.

| Domaine | Service |
| --- | --- |
| `home-ez.app` | front |
| `www.home-ez.app` | redirigé vers `home-ez.app` |
| `api.home-ez.app` | back (API, WebSocket, SSE, photos de profil) |
| `status.home-ez.app` | supervision (Uptime Kuma) |

## 1. DNS (chez le registrar)

Quatre enregistrements **A** vers l'IP du VPS : `home-ez.app`, `www.home-ez.app`, `api.home-ez.app`, `status.home-ez.app`.
Vérifier avant de continuer : `dig +short api.home-ez.app` doit renvoyer l'IP du VPS.

## 2. Préparer le VPS (une seule fois)

```bash
scp deploy/setup-vps.sh root@<IP>:/root/
ssh root@<IP> "bash /root/setup-vps.sh deploy"
```

Le script met le système à jour, installe Docker, active le pare-feu (SSH, 80, 443 uniquement), fail2ban et les mises à jour de sécurité automatiques, crée l'utilisateur `deploy` et le dossier `/opt/homeez`.

Ajouter ensuite la clé SSH publique de déploiement dans `/home/deploy/.ssh/authorized_keys` (voir étape 5).

## 3. Fichiers de l'application

Depuis le poste local, à la racine du repo :

```bash
scp compose.prod.yml nginx.conf deploy@<IP>:/opt/homeez/
scp -r deploy deploy@<IP>:/opt/homeez/
scp deploy/.env.prod.example deploy@<IP>:/opt/homeez/.env
```

Puis sur le VPS, remplir `/opt/homeez/.env` (un secret par ligne, généré avec `openssl rand -hex 32`) et le protéger : `chmod 600 /opt/homeez/.env`.

## 4. Premier certificat HTTPS puis premier démarrage

Sur le VPS, en tant que `deploy` :

```bash
cd /opt/homeez
./deploy/init-certs.sh          # certificat Let's Encrypt (port 80 libre, DNS déjà en place)
./deploy/deploy.sh latest       # récupère les images et démarre tout
```

Au premier démarrage, le back crée les tables avec la migration TypeORM (`migrationsRun` en production).

Renouvellement automatique des certificats (`crontab -e`) :

```
0 3 * * 1 /opt/homeez/deploy/renew-certs.sh >> /home/deploy/certs.log 2>&1
```

## 5. Déploiement automatique (GitHub Actions)

À chaque push sur `main`, la CI teste, construit les images, les pousse sur GHCR, copie `compose.prod.yml`, `nginx.conf` et `deploy/*.sh` sur le VPS, puis lance `deploy/deploy.sh <sha>`.

Secrets à créer dans GitHub (Settings → Secrets and variables → Actions) :

| Secret | Valeur |
| --- | --- |
| `VPS_HOST` | IP du VPS |
| `VPS_USER` | `deploy` |
| `VPS_SSH_KEY` | clé **privée** d'une paire générée pour la CI (`ssh-keygen -t ed25519 -f homeez-deploy -N ""`), dont la clé publique est dans `/home/deploy/.ssh/authorized_keys` |

Variables optionnelles (onglet Variables) : `NEXT_PUBLIC_API_URL` (défaut `https://api.home-ez.app`), `NEXT_PUBLIC_WS_URL` (défaut `wss://api.home-ez.app`), `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`.

> Les variables `NEXT_PUBLIC_*` sont intégrées au moment du build de l'image front : les changer demande un nouveau build, pas seulement un redémarrage.

## 6. Supervision (Uptime Kuma)

Uptime Kuma vérifie que le site répond et que chaque conteneur tourne, et prévient l'équipe en cas de panne. Les erreurs applicatives restent suivies par Sentry.

- `GET https://api.home-ez.app/health` : 200 si l'API et la base répondent, 503 sinon.
- Chaque service a un healthcheck Docker (`docker compose -f compose.prod.yml ps` affiche `healthy` / `unhealthy`).
- Uptime Kuma lit l'état des conteneurs via `docker-proxy`, en lecture seule (aucune action possible sur les conteneurs).

### Mise en place (une seule fois, sur un VPS déjà en production)

1. **DNS** : ajouter un enregistrement **A** `status` vers l'IP du VPS, puis attendre que `dig +short status.home-ez.app` renvoie cette IP.
2. **Déployer** la version qui contient la supervision (merge sur `main`, ou `./deploy/deploy.sh <sha>`).
3. **Certificat** : ajouter `status.home-ez.app` au certificat existant, sans couper le site :
   ```bash
   cd /opt/homeez && ./deploy/expand-certs.sh
   ```
   (Sur une installation neuve, `init-certs.sh` inclut déjà ce sous-domaine.)
4. **Compte admin, tout de suite** : ouvrir https://status.home-ez.app et créer le compte admin. Tant qu'il n'existe pas, le premier visiteur peut le créer : ne pas laisser cette page ouverte.
5. **Double authentification** : Settings → Security → Two Factor Authentication.

### Sondes à créer

| Nom | Type | Cible |
| --- | --- | --- |
| Site | HTTP(s) | `https://home-ez.app` (cocher « Certificate Expiry Notification ») |
| API | HTTP(s) | `https://api.home-ez.app/health` (même option) |
| Conteneur front | Docker Container | `homeez-front` |
| Conteneur back | Docker Container | `homeez-back` |
| Conteneur postgres | Docker Container | `homeez-postgres` |
| Conteneur nginx | Docker Container | `homeez-nginx` |

Pour les sondes « Docker Container », déclarer d'abord l'hôte Docker (Settings → Docker Hosts) : type **TCP / HTTP**, URL `tcp://docker-proxy:2375`.

### Alertes

- **Discord** (principal) : dans le salon de l'équipe, Paramètres du salon → Intégrations → Webhooks → copier l'URL, puis dans Uptime Kuma : Settings → Notifications → Discord. Cocher « Apply on all existing monitors ».
- **E-mail** (secours) : Settings → Notifications → SMTP, avec le SMTP Brevo déjà utilisé par le back, à activer au moins sur les sondes « API » et « Conteneur postgres ».
- Tester : `docker compose -f compose.prod.yml stop front`, vérifier que l'alerte arrive, puis `docker compose -f compose.prod.yml start front`.

### Sauvegarde

La configuration (sondes, comptes, historique) est dans le volume `uptime_data` :

```bash
docker run --rm -v homeez_uptime_data:/data -v "$PWD":/backup alpine tar czf /backup/uptime-kuma.tar.gz -C /data .
```

> Uptime Kuma tourne sur le même VPS : si le VPS entier tombe, il ne peut pas prévenir. Une sonde externe (ex. UptimeRobot sur `/health`) couvre ce cas.

## 7. Sauvegardes (3-2-1)

Chaque nuit, `deploy/backup.sh` sauvegarde la base, les fichiers uploadés (photos de profil) et le `.env`.

| Règle | Application |
| --- | --- |
| **3** copies | la production, une archive sur le VPS (`backups/`), une archive externe |
| **2** supports | le disque du VPS et un stockage objet compatible S3 |
| **1** hors site | chez un autre hébergeur que le VPS, chiffrée avant l'envoi |

Conservation : 7 archives sur le VPS, 30 jours à l'extérieur. Après chaque envoi, la copie externe est relue, déchiffrée et comparée à l'archive locale.

### Mise en place (une seule fois)

1. **Stockage externe** : créer un bucket **privé** chez un autre hébergeur que le VPS, de préférence en Europe (données personnelles), et une clé d'accès limitée à ce bucket.
2. **Configuration** : ajouter les variables `BACKUP_*` de `.env.prod.example` dans `/opt/homeez/.env`. Générer `BACKUP_PASSPHRASE` avec `openssl rand -hex 32` et **la garder aussi dans un gestionnaire de mots de passe** : si le VPS est perdu, elle est indispensable pour lire les sauvegardes.
3. **Sonde Uptime Kuma** : type **Push**, nom `Sauvegarde`, intervalle `93600` s (26 h), 0 essai supplémentaire. Copier l'URL dans `BACKUP_KUMA_PUSH_URL`. Discord est alerté si la sauvegarde échoue ou n'a pas eu lieu.
4. **Premier lancement** :
   ```bash
   cd /opt/homeez && ./deploy/backup.sh && ./deploy/restore.sh --list
   ```
5. **Cron** (`crontab -e`, utilisateur `deploy`) :
   ```
   30 3 * * * /opt/homeez/deploy/backup.sh >> /opt/homeez/backups/backup.log 2>&1
   ```

### Restaurer

```bash
cd /opt/homeez
./deploy/restore.sh --list           # archives disponibles
./deploy/restore.sh --fetch <nom>    # rapatrier une archive externe
./deploy/restore.sh --test <nom>     # vérifier qu'elle se restaure, sans toucher à la production
./deploy/restore.sh <nom>            # REMPLACE la production (confirmation demandée)
```

Faire un `--test` une fois par mois : une sauvegarde jamais restaurée n'est pas une sauvegarde sûre.

**VPS perdu** : préparer un nouveau VPS (sections 1 à 3) avec un `.env` contenant les variables `BACKUP_*` et des valeurs provisoires `POSTGRES_*`, `REGISTRY` et `CERTBOT_EMAIL`. Lancer `--fetch <nom>`, puis récupérer l'ancien `.env` **avant le premier démarrage** : `tar -xOf backups/<nom> env > .env && chmod 600 .env`. Continuer avec la section 4, puis `./deploy/restore.sh <nom>`.

## Commandes utiles (sur le VPS)

```bash
cd /opt/homeez
docker compose -f compose.prod.yml ps                 # état des services
docker compose -f compose.prod.yml logs -f back       # logs du back
./deploy/deploy.sh <sha>                              # revenir à une version précise
```

## Base de données : migrations

En production, le schéma n'est jamais synchronisé automatiquement : il évolue par migrations (`migrationsRun`). En dev, `synchronize` reste actif.

Toute modification d'une entité ORM (`*.orm-entity.ts`) doit être accompagnée d'une migration, dans la même PR.

> ⚠️ Ne pas générer la migration contre ta base de dev : `synchronize` y a déjà appliqué le changement, donc TypeORM ne voit aucune différence (« No changes in database schema were found »). Il faut une base qui n'a que les migrations existantes.

Avec le `compose.yml` de dev lancé, depuis la racine du repo :

```bash
# 1. Base de travail vide (une seule fois)
docker compose exec postgres sh -c 'createdb -U "$POSTGRES_USER" homeez_migrations'

# 2. Y appliquer les migrations existantes
docker compose exec back sh -c 'DATABASE_URL="${DATABASE_URL%/*}/homeez_migrations" npm run migration:run'

# 3. Générer la migration (nom en anglais, PascalCase)
docker compose exec back sh -c 'DATABASE_URL="${DATABASE_URL%/*}/homeez_migrations" npm run migration:generate -- src/infrastructure/database/migrations/AddDueDateToChores'
```

Ensuite :

1. Relire le fichier généré : le `up` ne doit faire que le changement attendu (attention aux `DROP` imprévus), le `down` doit l'annuler.
2. Tester : relancer l'étape 2, puis `migration:revert` et de nouveau `migration:run`.
3. Commiter l'entité et la migration ensemble. La migration s'appliquera au prochain déploiement.

Ne jamais modifier une migration déjà mergée dans `develop` : pour corriger, en créer une nouvelle.
