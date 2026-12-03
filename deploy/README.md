# Mise en production (VPS)

Architecture : un VPS avec Docker. `compose.prod.yml` lance `nginx` (HTTPS, ports 80/443), `front` (Next.js), `back` (NestJS) et `postgres`. Seul nginx est exposé.

| Domaine | Service |
| --- | --- |
| `home-ez.app` | front |
| `www.home-ez.app` | redirigé vers `home-ez.app` |
| `api.home-ez.app` | back (API, WebSocket, SSE, photos de profil) |

## 1. DNS (chez le registrar)

Trois enregistrements **A** vers l'IP du VPS : `home-ez.app`, `www.home-ez.app`, `api.home-ez.app`.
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
