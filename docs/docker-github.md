# GitHub, Docker & Infrastructure

Documentation de l'architecture d'infrastructure, des conteneurs Docker (développement et production), du reverse proxy Nginx, des variables d'environnement et du pipeline CI/CD GitHub Actions.

## Docker

### `compose.yml` (développement)

Le fichier `compose.yml` définit nos 4 conteneurs et leur communication au sein d'un réseau privé virtuel Docker :

- **`front` (Next.js)** :
  - **Build** : utilise `./front/Dockerfile` avec l'étape `target: development`.
  - **Ports** : mapping `"${FRONT_PORT:-3000}:3000"` → le port 3000 de votre Mac/PC communique avec le port 3000 interne du conteneur.
  - **Volumes** : `./front:/usr/src/app` synchronise le code local en direct (hot-reload) ; `/usr/src/app/node_modules` et `/usr/src/app/.next` sont anonymisés pour empêcher votre système d'exploitation d'écraser les dépendances Linux Alpine du conteneur.
  - **Environnement** : `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, et `API_URL=http://back:3001` (adresse interne Docker pour les appels serveur Next.js).
  - **Dépendance** : `depends_on: - back` (attend que le backend soit prêt).

- **`back` (NestJS)** :
  - **Build** : utilise `./back/Dockerfile` avec `target: development`.
  - **Ports** : mapping `"${BACK_PORT:-3001}:3001"`.
  - **Environnement** : `DATABASE_URL` construite à partir des variables Postgres, les secrets d'authentification et de chiffrement (`JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN`, `TWO_FACTOR_ENCRYPTION_KEY`), `FRONTEND_URL`, plus les `MAIL_*` (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`) lues par `NodemailerMailSender`. Plus d'`env_file` : seules les variables listées dans `environment` arrivent dans le conteneur (le `.env` contient aussi le mot de passe de la base). Le `.env` reste nécessaire : Compose s'en sert pour remplir les `${...}`, en dev comme sur le VPS. Valeurs par défaut obligatoires (`${MAIL_PORT:-1025}`, `${MAIL_FROM:-noreply@homeez.fr}`) : un `${MAIL_PORT}` sans défaut donne une chaîne vide, et le code fait `Number(config.get('MAIL_PORT') ?? 1025)`, donc `Number("")` vaut `0` au lieu du port par défaut.
  - **Dépendance avec Healthcheck** : `depends_on: postgres: { condition: service_healthy }`. Le back attend le feu vert explicite de la base de données.

- **`postgres` (PostgreSQL 16 Alpine)** :
  - **Image** : `postgres:16-alpine` (image Linux ultra-légère et sécurisée).
  - **Ports** : mapping `"127.0.0.1:${POSTGRES_PORT:-5432}:5432"` → la base n'est accessible que depuis votre machine locale (`127.0.0.1`), jamais depuis le réseau extérieur.
  - **Volume persistant** : `postgres_data:/var/lib/postgresql/data` (conserve vos données même si le conteneur redémarre).
  - **Healthcheck** : exécute `pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}` toutes les 5 secondes. Tant que Postgres initialise ses fichiers, le conteneur renvoie `"starting"`, puis passe en `"healthy"`.

- **`adminer` (Interface BDD)** :
  - **Image** : `adminer:latest` sur `"127.0.0.1:8080:8080"` (accessible uniquement en local). Connecté au réseau Docker, il communique avec le conteneur `postgres` via le nom d'hôte `postgres`.
  - **Profil (`profiles: [dev]`)** : Adminer n'est plus démarré par défaut lors d'un simple `docker compose up` pour limiter la surface exposée ; pour le lancer en développement, il faut utiliser `docker compose --profile dev up`.

### `compose.prod.yml` (production)

Le fichier `compose.prod.yml` définit l'environnement de production. Contrairement au `compose.yml` de développement, il n'y a pas de volumes de code ni d'Adminer — tout est optimisé pour la stabilité et la sécurité :

- **`front` (Next.js)** :
  - **Image** : récupérée depuis le registre Docker (`${REGISTRY}/homeez-front:${TAG:-latest}`), buildée automatiquement par GitHub Actions.
  - **Pas de volume de code** : le code est intégré dans l'image au moment du build.
  - **`restart: always`** : redémarre automatiquement en cas de crash ou de reboot du VPS.
  - **Dépendance** : `depends_on: - back`.

- **`back` (NestJS)** :
  - **Image** : récupérée depuis le registre Docker (`${REGISTRY}/homeez-back:${TAG:-latest}`).
  - **`NODE_ENV=production`** : dans ce projet, désactive `synchronize` (TypeORM) et active `secure` sur les cookies. Sans `synchronize`, les tables ne sont pas créées automatiquement : il faut des migrations avant le premier déploiement.
  - **Variables** : les `MAIL_*` sont les mêmes qu'en dev, et `MAIL_PORT` vaut `587` par défaut, avec en plus `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` pour les notifications push.
  - **`restart: always`** et dépendance avec healthcheck sur `postgres`.

- **`postgres` (PostgreSQL 16 Alpine)** :
  - Identique au dev mais sans port exposé à l'extérieur — la base de données n'est accessible que depuis le réseau Docker interne, jamais depuis l'extérieur.
  - **`restart: always`**.

- **`nginx` (Reverse Proxy)** :
  - **Image** : `nginx:alpine`.
  - **Ports** : `80` (HTTP) et `443` (HTTPS) — les seuls ports exposés par le compose. Le SSH (`22`) ne vient pas du compose : il est géré par le VPS et son pare-feu.
  - **Volumes** : monte `./nginx.conf` en lecture seule (`:ro`) et les certificats SSL Let's Encrypt (`/etc/letsencrypt`).
  - **Rôle** : reçoit tout le trafic entrant et le redirige vers le bon service selon le sous-domaine.
  - **`restart: always`**.

### `Dockerfile` (Front & Back)

Les Dockerfile du front et du back utilisent une architecture **Multi-Stage** :

```dockerfile
# 1. Étape BASE : Installe la version Node.js 20 Alpine commune
FROM node:20-alpine AS base

# 2. Étape DEVELOPMENT : Pour le travail quotidien des développeurs
FROM base AS development
RUN npm install
CMD ["npm", "run", "dev"] # Hot-reload actif (npm run start:dev côté back)

# 3. Étape BUILDER : Compile le projet pour la prod
FROM base AS builder
RUN npm ci
RUN npm run build

# 4. Étape PRODUCTION : Image finale ultra-légère et sécurisée
FROM node:20-alpine AS production
USER node # Utilisateur non-root obligatoire (nextjs côté front)
```

**Pourquoi ce choix ?**

- **En Développement** : on active le hot-reload (`npm run dev` / `npm run start:dev`) et on conserve les dépendances de dev (TypeScript, ESLint...).
- **En Production** : l'image finale ne contient que le code compilé (`dist/` côté back ou `.next/standalone` côté front), sans les outils de dev, et s'exécute avec un utilisateur non-privilégié (`USER node` / `USER nextjs`).

### `nginx.conf`

Le fichier `nginx.conf` configure le reverse proxy en production. Il fait le lien entre internet et les conteneurs Docker via 3 blocs serveur :

- **Redirect HTTP → HTTPS** :
  - Écoute sur le port `80` pour `home-ez.app`, `www.home-ez.app` et `api.home-ez.app`.
  - Redirige automatiquement toutes les requêtes HTTP vers HTTPS (`return 301 https://$host$request_uri;`).

- **Front (`home-ez.app` et `www.home-ez.app`)** :
  - Écoute sur le port `443` avec SSL.
  - Certificat SSL Let's Encrypt (`/etc/letsencrypt/live/home-ez.app/`). Le bloc `api.home-ez.app` utilise le même certificat : Certbot doit donc l'avoir généré avec les trois domaines (`-d home-ez.app -d www.home-ez.app -d api.home-ez.app`).
  - Redirige les requêtes vers le conteneur `front` sur le port `3000`.
  - Transmet les headers nécessaires (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`) pour que le front connaisse la vraie IP du client.

- **Back (`api.home-ez.app`)** :
  - Écoute sur le port `443` avec SSL.
  - Redirige les requêtes vers le conteneur `back` sur le port `3001`.
  - **WebSocket (`/socket.io`)** : configuration spéciale avec `Upgrade` et `Connection: upgrade` pour le chat temps réel (`MessagesGateway`).
  - **SSE (`/chores/stream` et `/events/stream`)** : désactive le buffering Nginx (`proxy_buffering off`), prévu pour les mises à jour du kanban et du calendrier.

### Variables d'Environnement (`.env`)

#### 1. Différence `FRONT_PORT` vs `FRONTEND_URL`

- `FRONT_PORT=3000` : port utilisé par Docker Compose pour ouvrir l'accès sur votre machine localement.
- `FRONTEND_URL=http://localhost:3000` : URL applicative utilisée par le Back NestJS pour autoriser les requêtes (sécurité CORS) et générer les liens dans les emails (vérification d'e-mail, Magic Link, Reset Mdp, redirection OAuth).

#### 2. La convention `NEXT_PUBLIC_` dans Next.js

- Les variables comme `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET` ou `TWO_FACTOR_ENCRYPTION_KEY` sont strictement privées (seul le serveur peut les lire).
- Les variables commençant par `NEXT_PUBLIC_` (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`) sont injectées dans le navigateur du client par Next.js pour que les composants React puissent contacter l'API, les WebSockets et l'analytique.

#### 3. Variables supplémentaires (auth, mail, push, monitoring)

- `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN` : secrets et durées de vie distincts pour signer les `access_token` (15 min) et les `refresh_token` (7 jours).
- `TWO_FACTOR_ENCRYPTION_KEY` : clé utilisée par le back pour chiffrer et déchiffrer en AES-256-GCM les secrets TOTP de la double authentification (obligatoire en production au démarrage de `AuthModule` ; en dev uniquement, une clé par défaut est utilisée si absente).
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` : identifiants OAuth2 Google et URL de retour (`http://localhost:3001/auth/google/callback` en dev) utilisés par `GoogleStrategy` (obligatoires en production).
- `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` : utilisées par le back pour envoyer les emails (vérification d'e-mail, Magic Link, reset mot de passe, alertes 2FA). Le code utilise Nodemailer (SMTP) ; si `MAIL_HOST` est vide en dev, les e-mails sont simulés dans la console du back.
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` : clés pour les notifications push Web (PWA). À générer une seule fois via `npx web-push generate-vapid-keys`.
- `SENTRY_DSN` : URL de connexion à Sentry pour le signalement d'erreurs en production. Optionnel en dev.
- `REGISTRY` : URL du registre Docker (`ghcr.io/homee-z/app` : `ghcr.io/` + `github.repository`). Utilisé uniquement par le `compose.prod.yml`.
- `TAG` : tag de l'image Docker à déployer (ex : `latest` ou un SHA de commit). Utilisé uniquement par le `compose.prod.yml`.

## GitHub & CI/CD

### Protection des branches

Si vous tentez de pusher directement sur `main` ou `develop`, Git affichera une erreur :

```text
remote: error: GH006: Protected branch update failed.
```

C'est tout à fait normal et voulu ! Les règles configurées :

- **Pull Request obligatoire** : tout le code doit passer par une Pull Request depuis une branche de feature (`feature/*`).
- **1 approbation minimum requise** : avant de pouvoir cliquer sur Merge, au moins 1 camarade de l'équipe doit relire la PR et donner son accord (`Approve`).
- **Résolution des conversations** : s'il y a des remarques en commentaire sur votre code, la PR ne peut être fusionnée tant que les discussions ne sont pas marquées comme résolues.
- **Branches à jour obligatoires** : si de nouveaux commits ont été fusionnés sur `develop` entre temps, vous devez mettre votre branche à jour (`git pull origin develop`) avant de merger.
- **Interdiction de contournement** : ces règles s'appliquent à tous les membres de l'équipe, y compris les administrateurs du dépôt.

### Intégration et Déploiement Continus (CI/CD)

Le projet utilise GitHub Actions (`.github/workflows/deploy.yml`) pour automatiser le contrôle qualité, le build de conteneurs et le déploiement.

```mermaid
flowchart TD
    A[Push / PR sur main ou develop] --> B[Job 1: Run Unit Tests & Linting]
    B --> C1[cd back && npm ci && npm run test]
    B --> C2[cd front && npm ci && npm run lint]
    C1 & C2 --> D{Contrôles Qualité Validés ?}
    D -- Non ❌ --> E[Bloquer la PR / Échec du Pipeline]
    D -- Oui ✅ --> F[Job 2: Build & Push Docker Images GHCR]
    F --> G1[Build Docker Image Front - Target Production]
    F --> G2[Build Docker Image Back - Target Production]
    G1 & G2 --> H[Push vers ghcr.io/homee-z/app]
    H --> I{Branche main ?}
    I -- Oui --> J[Job 3: SSH Deploy sur VPS]
    J --> K[docker compose -f compose.prod.yml pull & up -d]
    I -- Non develop --> L[Images prêtes sur GHCR]
```

#### 1. Déclencheurs du Pipeline (Triggers)

Le workflow se déclenche automatiquement à chaque :
- `push` sur les branches `main` et `develop`.
- `pull_request` ciblant `main` et `develop`.

#### 2. Composition des Jobs GitHub Actions

- **Job 1 : Run Unit Tests & Linting (`test`)** :
  - Environnement : `ubuntu-latest` sous Node.js 22 (`setup-node@v4` avec cache npm activé).
  - Backend (NestJS) : exécute `cd back && npm ci && npm run test` pour s'assurer qu'aucune régression fonctionnelle n'est introduite.
  - Frontend (Next.js) : exécute `cd front && npm ci && npm run lint` pour vérifier le respect des normes de code et de syntaxe via ESLint.

- **Job 2 : Build & Push Docker Images (GHCR) (`build-and-push`)** :
  - Dépendance : nécessite la réussite préalable du Job 1 (`needs: test`).
  - Condition : s'exécute uniquement lors d'un événement `push` sur `main` ou `develop`.
  - Authentification GHCR : connexion sécurisée au registre de conteneurs de GitHub (`ghcr.io`) à l'aide de `${{ secrets.GITHUB_TOKEN }}`.
  - Build Multi-stage (`target: production`) : génère les images `ghcr.io/homee-z/app/homeez-back` et `ghcr.io/homee-z/app/homeez-front`, marquées avec les tags `:latest` et `:${{ github.sha }}` pour la traçabilité des commits.

- **Job 3 : Déploiement SSH sur VPS (`deploy`)** :
  - Dépendance : nécessite la réussite du Job 2 (`needs: build-and-push`).
  - Condition : strictement réservé au `push` sur la branche de production `main`.
  - Mécanisme : utilise l'action `appleboy/ssh-action@v1` pour exécuter à distance via SSH sur le VPS :

```bash
cd /opt/homeez
export TAG=${{ github.sha }}
docker compose -f compose.prod.yml pull
docker compose -f compose.prod.yml up -d
```

Permet un déploiement sans interruption de service (Zero-Downtime Deployment).

### 💡 Points d'Attention & Résolutions Techniques CI/CD

- **Compatibilité NestJS 11 vs NestJS 12 avec Jest** : les packages `@nestjs/*` v12 imposent l'utilisation de modules purs ESM (`type: module`), ce qui provoquait l'erreur `Must use import to load ES Module` sous Jest avec CommonJS. Nous avons fixé la dépendance sur `@nestjs/common@^11.0.10` pour préserver un exécuteur de tests unitaires stable et ultra-rapide.
- **Résolution TypeScript (`tsconfig.json`)** : ajout explicite de `"rootDir": "./"` et `"moduleResolution": "node"` dans la configuration backend pour empêcher l'erreur `TS5011` lors des builds de tests unitaires sur les runners GitHub Actions Linux.

