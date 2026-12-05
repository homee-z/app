# Descriptions des 5 PRs

> **Ordre de merge sur GitHub :** `1 → 2 → 3 → 4 → 5`.  
> Une fois une PR mergée dans `develop`, change la base de la PR suivante vers `develop` via le bouton **Edit** en haut de la PR sur GitHub.

---

## PR 1 — `chore/security-headers-csrf-infra` *(base : `develop`)*

- **Lien pour ouvrir la PR :** https://github.com/homee-z/app/compare/develop...chore/security-headers-csrf-infra?expand=1
- **Commit :** `f735187` *(16 nov. 19:22)* — `chore(security): add CSP nonce, security headers, CORS, CSRF middleware and compose hardening`
- **Titre :** `chore(security): ajout headers sécurité, CSP, CSRF, CORS & config Docker`

```markdown
## Ce que j'ai fait
Pour sécuriser les requêtes entre le front et le back avant les PRs d'auth :

### Back (`back/`)
- **Protection CSRF** (`csrf.middleware.ts`, `main.ts`) : sur les requêtes `POST`, `PUT`, `PATCH`, `DELETE` qui envoient un cookie de session, je bloque en `403` si l'en-tête `X-Requested-With: XMLHttpRequest` n'est pas présent.
- **CORS & Helmet** (`main.ts`) : je n'autorise que `FRONTEND_URL` (et `localhost` / `127.0.0.1` uniquement en dev), avec `trust proxy` et écoute sur `0.0.0.0`.
- **Rate limiting** (`HouseholdsController`) : limite à 10 requêtes / 60s sur `POST /households/join`.
- **E-mails** (`html-escape.ts`, `nodemailer-mail-sender.ts`) : j'échappe les caractères HTML dans les mails et je masque les `?token=...` dans les logs en dev (`?token=[REDACTED]`).
- Ajustements sur `GlobalExceptionFilter`, `ResponseInterceptor`, `app.module.ts`, `app.controller.spec.ts` et ajout de `coverage/` dans `.gitignore`.

### Front (`front/`)
- **CSP + `nonce`** (`proxy.ts`, `layout.tsx`) : génération d'un identifiant aléatoire à chaque requête pour autoriser uniquement nos scripts (y compris Plausible). Lors du refresh serveur sur `/auth/refresh`, je transmets bien `X-Requested-With`, `User-Agent` et `X-Forwarded-For`.
- **Blocage `/login` et `/register` quand connecté** (`proxy.ts`) : si l'utilisateur a déjà une session valide (vérifiée via `/auth/me` ou renouvelée via `/auth/refresh`), il est redirigé vers `/dashboard`.
- **Headers HTTP & requêtes API** (`next.config.ts`, `api.client.ts`) : ajout des headers de sécurité (`X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `HSTS` en prod), suppression de `X-Powered-By`, et envoi automatique de `X-Requested-With: XMLHttpRequest` dans `request()` et `refreshSession()`.
- Suppression de deux `console.log` qui traînaient (`(protected)/layout.tsx`, `RoleGuard.tsx`) et exclusion de `.next` dans `tsconfig.json`.

### Docker (`compose.yml`)
- Postgres et Adminer sont maintenant limités à `127.0.0.1`, et `adminer` passe sous le profil `dev`.

## Tests
- Back (`npm run build && npm run lint && npm test`) : OK (**47/47 suites, 180/180 tests**)
- Front (`tsc --noEmit && npm run lint && npm test`) : OK (**1/1 suite, 4/4 tests**)
```

---

## PR 2 — `feat/auth-sessions-audit` *(base : `chore/security-headers-csrf-infra`)*

- **Lien pour ouvrir la PR :** https://github.com/homee-z/app/compare/chore/security-headers-csrf-infra...feat/auth-sessions-audit?expand=1
- **Commits :**
  - `d9c6c85` *(18 nov. 21:14)* — `feat(auth): add user sessions, refresh rotation, theft detection and security audit logs`
  - `62c4e01` *(19 nov. 18:43)* — `feat(front): add logout page and security settings sessions and audit UI`
- **Titre :** `feat(auth): gestion des sessions, rotation du refresh token & logs de sécurité`

```markdown
## Ce que j'ai fait
Suite de la PR 1 : suivi des sessions en base de données, rafraîchissement sécurisé des tokens et page pour gérer ses appareils connectés.

### Back (`back/`)
- **Nouvelles tables & entités** : `user_sessions` (`UserSession`) et `security_audit_logs` (`SecurityAuditLog`) avec leurs repositories Postgres et InMemory (et suppression de l'ancien `in-memory-user.repository.ts` en doublon).
- **Tokens séparés & rotation** (`AuthSessionService`, `AuthController`) :
  - L'`access_token` (15 min, `type: 'access'`) utilise `JWT_SECRET` et le `refresh_token` (7 jours, `type: 'refresh'`) utilise `JWT_REFRESH_SECRET`, chacun lié à un `sessionId`.
  - Sur `POST /auth/refresh`, l'ancien refresh token est révoqué et remplacé par un nouveau. Si quelqu'un essaie de réutiliser un refresh token déjà révoqué, toutes les sessions du compte sont coupées.
  - Sur `POST /auth/logout`, la session est révoquée en base et l'action `LOGOUT` est enregistrée.
  - `GET /auth/me` lit maintenant l'utilisateur directement en base.
- **Vérification de session active** (`AuthGuard`, `MessagesGateway`) : vérifie en base que la session du token n'a pas été révoquée.
- **Nouvelles routes** (`SessionsController`) :
  - `GET /auth/sessions` : liste des appareils connectés (`isCurrent` indique l'appareil actuel)
  - `DELETE /auth/sessions/other` : déconnecter tous les autres appareils
  - `DELETE /auth/sessions/:id` : déconnecter un appareil précis
  - `GET /auth/security-logs` : historique des actions de sécurité

### Front (`front/`)
- Nouvelle page `/parametres/securite` (`SecurityCard`) avec la liste des appareils connectés et le journal d'activité.
- Ajout de l'onglet **Sécurité** dans `/parametres/profil` et `/parametres/foyer`, page `/logout`, boutons/champs réutilisables (`Button`, `Input`) et méthodes dans `auth.api.ts`.

## Tests
- Back (`npm run build && npm run lint && npm test`) : OK (**55/55 suites, 198/198 tests**)
- Front (`tsc --noEmit && npm run lint && npm test`) : OK (**1/1 suite, 4/4 tests**)
```

---

## PR 3 — `feat/auth-verification-login-password` *(base : `feat/auth-sessions-audit`)*

- **Lien pour ouvrir la PR :** https://github.com/homee-z/app/compare/feat/auth-sessions-audit...feat/auth-verification-login-password?expand=1
- **Commits :**
  - `6d115c9` *(21 nov. 15:31)* — `feat(auth): add email verification, CNIL login timing protection and single-use magic links`
  - `64f1cdb` *(23 nov. 14:16)* — `feat(auth): add forgot/reset password and authenticated change-password backend flows`
  - `a11ec75` *(24 nov. 20:07)* — `feat(front): add auth UI pages for verification, login, magic link and password management`
- **Titre :** `feat(auth): vérif e-mail, règles CNIL, magic link & gestion mot de passe`

```markdown
## Ce que j'ai fait
Suite de la PR 2 : mise au propre de l'inscription, de la connexion, du magic link et de toute la partie mot de passe.

### Back (`back/`)
- **Vérification d'e-mail** (`register`, `verify-email`, `resend-verification`) :
  - À l'inscription, un lien valable 24h (avec un identifiant hashé en SHA-256 en base) est envoyé par mail. L'API renvoie un `201` générique (`requiresEmailVerification: true`) et lance quand même le hash bcrypt si le mail existe déjà pour ne pas révéler si un compte existe.
  - `POST /auth/verify-email` valide le compte (lien utilisable une seule fois) et connecte l'utilisateur.
  - `POST /auth/resend-verification` remplace l'ancien lien et renvoie un mail.
- **Connexion & Magic Link** (`login`, `magic-link/*`) :
  - Si l'e-mail n'existe pas au login, un `bcrypt.compare` factice est exécuté pour garder le même temps de réponse.
  - Blocage si le compte est verrouillé (5 essais / 15 min), si l'e-mail n'est pas vérifié (`403`) ou si le mot de passe date de plus de 60 jours (`403`).
  - Les Magic Links sont maintenant à usage unique (hash SHA-256 en base) et réservés aux comptes vérifiés.
- **Mot de passe oublié / réinitialisation / modification** :
  - `POST /auth/forgot-password` et `POST /auth/reset-password` : lien valable 15 min à usage unique, règles CNIL partagées (`validatePasswordPolicy`, 12 caractères + majuscule/minuscule/chiffre/spécial), interdit de remettre l'ancien mot de passe, coupe toutes les sessions existantes et envoie un mail d'alerte.
  - `POST /auth/change-password` : demande le mot de passe actuel (bloque après 5 erreurs), déconnecte les autres appareils, enregistre `PASSWORD_CHANGED` et envoie un mail d'alerte.
- **Exceptions & Rate limit** : les erreurs auth héritent maintenant de `DomainError` / `ConflictError` / `NotFoundError` pour renvoyer les bons codes HTTP (`400`, `409`, `404`), avec `@Throttle` sur les routes sensibles (5 ou 10 req / 60s).

### Front (`front/`)
- Composants (`AuthLayout`, `EmailVerificationSentStep`, `MagicLinkSteps`, `PasswordCriteria`).
- Pages `/login`, `/register`, `/auth/verify`, `/auth/verify-email`, `/forgot-password`, `/reset-password` et carte pour changer son mot de passe dans `/parametres/securite`.

## Tests
- Back (`npm run build && npm run lint && npm test`) : OK (**58/58 suites, 214/214 tests**)
- Front (`tsc --noEmit && npm run lint && npm test`) : OK (**1/1 suite, 4/4 tests**)
```

---

## PR 4 — `feat/auth-2fa-google` *(base : `feat/auth-verification-login-password`)*

- **Lien pour ouvrir la PR :** https://github.com/homee-z/app/compare/feat/auth-verification-login-password...feat/auth-2fa-google?expand=1
- **Commits :**
  - `214e7b8` *(26 nov. 19:46)* — `feat(auth): add TOTP two-factor authentication with AES-256-GCM encryption`
  - `7429bc3` *(28 nov. 16:12)* — `feat(auth): add Google OAuth login, account linking/unlinking and initial password setup`
- **Titre :** `feat(auth): 2FA (TOTP) & connexion/liaison Google OAuth`

```markdown
## Ce que j'ai fait
Suite de la PR 3 : ajout de la double authentification (2FA) et de la connexion via Google.

### Double authentification (2FA TOTP)
- **Chiffrement des secrets** (`two-factor-cipher.ts`) : les secrets 2FA sont chiffrés en AES-256-GCM en base grâce à `TWO_FACTOR_ENCRYPTION_KEY` (obligatoire en prod).
- **Use cases & Routes** (`TwoFactorController`, `OtplibTwoFactorService`) :
  - `POST /auth/2fa/generate` : génère un secret temporaire et un QR Code.
  - `POST /auth/2fa/enable` & `POST /auth/2fa/disable` : demande un code à 6 chiffres pour confirmer, envoie un mail à l'activation et enregistre dans les logs de sécurité.
  - `POST /auth/2fa/authenticate` : étape 2FA demandée au login (via `tempToken` 5 min) ou après Google (via cookie `httpOnly` `2fa_pending`). Les faux codes comptent dans le blocage après 5 essais.
  - Le changement de mot de passe demande aussi le code 2FA si elle est activée.
- **Front** : écrans `TwoFactorStep` (login), `TwoFactorPromptStep` et activation/désactivation dans `/parametres/securite`.

### Google OAuth2
- **Connexion / Inscription Google** (`GoogleStrategy`, `GoogleAuthGuard`, `LoginWithGoogleUseCase`) :
  - Vérifie que l'adresse Gmail est confirmée chez Google, enregistre `google_id` en base, redirige proprement vers `/login?error=oauth_failed` si l'utilisateur annule, et remet à zéro un éventuel compte non vérifié créé avant lui avec la même adresse.
- **Lier ou dissocier Google dans `/parametres/securite`** :
  - `POST /auth/google/link-intent` + callback Google pour associer un compte Google depuis les paramètres (`GOOGLE_LINKED`), en refusant si ce compte Google est déjà pris par quelqu'un d'autre (`409`).
  - `POST /auth/google/unlink` pour dissocier Google en confirmant son mot de passe (`GOOGLE_UNLINKED`).
- **Définir un mot de passe quand on s'est inscrit via Google** (`hasPassword`, `POST /auth/set-password`) :
  - Les comptes créés avec Google ont `has_password = false` (renvoyé par `GET /auth/me`).
  - Dans `/parametres/securite`, ils peuvent définir directement un mot de passe sans se déconnecter (et sans champ « mot de passe actuel »), ce qui débloque ensuite la connexion par e-mail ou la dissociation Google.
- **Config** : ajout des variables `TWO_FACTOR_ENCRYPTION_KEY` et `GOOGLE_*` dans `.env.example`, `compose.yml` et `compose.prod.yml` (+ config Jest/packages pour `otplib`, `qrcode` et `passport-google-oauth20`).

## Tests
- Back (`npm run build && npm run lint && npm test`) : OK (**63/63 suites, 239/239 tests**)
- Front (`tsc --noEmit && npm run lint && npm test`) : OK (**1/1 suite, 4/4 tests**)
```

---

## PR 5 — `feat/users-security-hardening` *(base : `feat/auth-2fa-google`)*

- **Lien pour ouvrir la PR :** https://github.com/homee-z/app/compare/feat/auth-2fa-google...feat/users-security-hardening?expand=1
- **Commit :** `a6b66d1` *(29 nov. 14:21)* — `feat(users): require password verification on email change and account deletion`
- **Titre :** `feat(users): vérif mot de passe sur changement d'e-mail & suppression de compte`

```markdown
## Ce que j'ai fait
Dernière PR (sur `feat/auth-2fa-google`) : sécurisation des modifications sensibles sur le compte utilisateur et rangement entre Profil et Sécurité.

### Back (`back/`)
- **Changement d'e-mail (`PATCH /users/me`)** : si l'utilisateur change d'adresse e-mail, il doit renseigner son mot de passe actuel (`403` si faux). Le compte repasse en non vérifié avec envoi d'un nouveau mail de confirmation et déconnexion de toutes les autres sessions.
- **Suppression de compte (`DELETE /users/me`)** : demande obligatoirement le mot de passe actuel (`403` si faux), supprime toutes les sessions en base puis le compte, et efface tous les cookies de session.
- Tests unitaires mis à jour dans `update-profile.usecase.spec.ts` et `users.controller.spec.ts`.

### Front (`front/`)
- Déplacement de la suppression de compte dans `DeleteAccountCard` sur `/parametres/securite` avec saisie du mot de passe actuel (`users.api.ts`, `user.types.ts`).
- Nettoyage de `/parametres/profil/page.tsx` pour retirer les anciens blocs mot de passe / 2FA / suppression désactivés.

## Tests
- Back (`npm run build && npm run lint && npm test`) : OK (**63/63 suites, 242/242 tests**)
- Front (`tsc --noEmit && npm run lint && npm test`) : OK (**1/1 suite, 4/4 tests**)
```

