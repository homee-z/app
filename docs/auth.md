# Auth

Documentation technique détaillée de la partie **Authentification & Sécurité** de Homee-z (Backend NestJS + Frontend Next.js), découpée par fonctionnalité. L'objectif est qu'une personne qui n'a jamais ouvert le code comprenne exactement le parcours complet (Front ↔ Back ↔ BDD), le rôle de chaque fichier et **le pourquoi de chaque décision**.

## Vue d'ensemble

Le choix fondamental de ce module est qu'**aucun token JWT n'est enregistré dans le `localStorage`, le `sessionStorage` ou renvoyé dans le corps JSON des réponses** :

- Les jetons sont stockés uniquement dans des **cookies `httpOnly`** (`access_token` valable 15 minutes et `refresh_token` valable 7 jours). Le JavaScript du navigateur ne peut pas les lire (ce qui évite qu'un script malveillant injecté dans la page puisse voler la session, c'est-à-dire une faille XSS), tout en permettant aux Server Components Next.js (`proxy.ts`, `(protected)/layout.tsx`) de vérifier l'authentification côté serveur avant d'afficher une page.
- Chaque connexion crée une ligne en base dans la table **`user_sessions`**. On obtient donc un système **hybride** : la rapidité du JWT sur les requêtes courantes, combinée à la maîtrise d'une session serveur (révocation immédiate d'un appareil et détection de vol de refresh token).

```mermaid
flowchart TD
    A[Client Next.js] -->|Inscription / Login / Magic Link / Google| B[AuthController / GoogleStrategy]
    B -->|Validation DTO + @Throttle| C[Use Cases Application]
    C -->|Règles métier CNIL sur User| D[(PostgreSQL : users)]
    C -->|2FA activée ?| E{2FA requise ?}
    E -- Oui --> F[Token temporaire 5 min 2fa_pending]
    F -->|POST /auth/2fa/authenticate| G[AuthSessionService]
    E -- Non --> G
    G -->|Crée ligne UserSession| H[(user_sessions)]
    G -->|Enregistre événement| I[(security_audit_logs)]
    G -->|Pose cookies httpOnly| J[access_token 15m + refresh_token 7j]
    A -->|Requêtes suivantes + X-Requested-With| K[CsrfMiddleware → AuthGuard]
    K -->|Vérifie JWT type access + session non révoquée| L[Accès autorisé]
```

| # | Sous-rubrique | Statut |
| --- | --- | --- |
| 1 | Inscription & Vérification d'e-mail | Fait |
| 2 | Connexion classique & Règles CNIL | Fait |
| 3 | Magic Link (connexion sans mot de passe) | Fait |
| 4 | Mot de passe oublié & Réinitialisation | Fait |
| 5 | Double authentification (2FA TOTP) | Fait |
| 6 | Connexion Google OAuth2 | Fait |
| 7 | Sessions actives, Refresh Token & Journal d'audit | Fait |
| 8 | Sécurité transverse (AuthGuard, CSRF, CORS, CSP & Headers) | Fait |

## 1. Inscription & Vérification d'e-mail

Conformément aux recommandations CNIL, un compte créé ne donne aucun accès tant que l'utilisateur n'a pas prouvé qu'il possède bien l'adresse e-mail saisie.

### Étape A — Formulaire d'inscription (`/register`)

- **Côté Front (`front/app/register/page.tsx`)** : le composant `PasswordCriteria` (`front/components/auth/PasswordCriteria.tsx`) vérifie le mot de passe en direct à chaque frappe selon 4 critères : au moins 12 caractères (`password.length >= 12`), au moins une majuscule (`/[A-Z]/`) et une minuscule (`/[a-z]/`), au moins un chiffre (`/[0-9]/`), et au moins un caractère spécial (`/[!@#$%^&*(),.?":{}|<>_\-+=~`[\]\\/]/`). Avant d'envoyer, le front vérifie aussi que la case CGU (`acceptTerms`) est cochée, puis appelle `authApi.register({ firstName, lastName: lastName || firstName, email, password })` (`POST /auth/register`).
- **Validation DTO & Domaine (`RegisterDto` + `Email`)** : `RegisterDto` (`back/src/infrastructure/frameworks/nest/dto/register.dto.ts`) impose `@IsEmail()`, `@MinLength(12)` sur `password` et `@IsNotEmpty()` sur `email`, `password`, `firstName`, `lastName`. Le Value Object `Email` (`back/src/domain/value-objects/email.value-object.ts`) nettoie l'adresse (`trim().toLowerCase()`) et la valide via `validator.isEmail()` (`InvalidEmailException` → `400`).
- **Génération du lien (`AuthController.register`)** : le controller génère un UUID `verificationTokenId` (`randomUUID()`), signe un JWT valable **24 heures** contenant `{ email: dto.email, type: 'email_verification', jti: verificationTokenId }`, et construit l'URL `${FRONTEND_URL}/auth/verify-email?token=${verificationToken}`.
- **Si l'e-mail existe déjà (`RegisterUserUseCase`)** : après avoir vérifié la politique de mot de passe (`WeakPasswordException` sinon), le use case exécute quand même `passwordHasher.hash(command.password)` (hachage `bcrypt` avec `saltRounds = 12`, donc volontairement lent : ~250 ms) avant de lever `UserAlreadyExistsException`. Le controller attrape cette erreur et renvoie exactement la même réponse `201` générique : `{ message: "Si cette adresse peut être utilisée, un email de confirmation a été envoyé.", requiresEmailVerification: true }`.
- **Si l'e-mail n'est pas encore utilisé** : il hashe le mot de passe avec `BcryptPasswordHasher` (`saltRounds = 12` : ajoute une valeur aléatoire unique à chaque mot de passe et répète le calcul 4 096 fois pour ralentir les tentatives de piratage), crée `User` (`role: 'member'`, `isVerified: false`, `twoFactorEnabled: false`, `failedLoginAttempts: 0`, `lockedUntil: null`), appelle `user.setVerificationToken(verificationTokenId)` qui stocke **`sha256(verificationTokenId)`** dans `user.verificationToken`, sauvegarde en base et envoie le mail via `IMailSender` en échappant `firstName` et `verificationUrl` avec `escapeHtml()`.
- **Retour côté Front** : voyant `requiresEmailVerification: true`, `/register` affiche l'écran `EmailVerificationSentStep` (`front/components/auth/EmailVerificationSentStep.tsx`), qui permet aussi de renvoyer un lien via `POST /auth/resend-verification`.

### Étape B — Clic sur le lien de confirmation (`/auth/verify-email?token=...`)

1. La page `front/app/auth/verify-email/page.tsx` lit `token` dans l'URL et appelle `authApi.verifyEmail(token)` (`POST /auth/verify-email`).
2. `AuthController.verifyEmail` vérifie la signature du JWT avec `JWT_SECRET` et exige `payload.type === 'email_verification' && payload.email && payload.jti`.
3. `VerifyEmailUseCase` charge l'utilisateur, vérifie qu'il n'est pas verrouillé (`!user.isLocked()`), puis appelle `user.consumeVerificationToken(payload.jti)` : il calcule `sha256(payload.jti)` et le compare à `user.verificationToken` avec `crypto.timingSafeEqual` (une comparaison qui met toujours exactement le même temps à s'exécuter pour qu'on ne puisse pas deviner la valeur en mesurant le temps de réponse). Si ça correspond, il passe `isVerified = true`, remet `verificationToken = null` et sauvegarde ; sinon il lève `InvalidOrExpiredTokenException`.
4. `AuthSessionService` crée une `UserSession`, pose les cookies `access_token` et `refresh_token`, trace `LOGIN_SUCCESS`, et le front redirige vers `/dashboard` après 1,5 seconde.

### Étape C — Renvoi d'e-mail (`POST /auth/resend-verification`)

- `AuthController.resendVerification` génère un nouveau `jti` et un nouveau lien 24 h.
- `RequestEmailVerificationUseCase` vérifie que l'utilisateur existe et n'est pas verrouillé ; si `user.isVerified` est déjà `true`, il s'arrête sans envoyer de mail. Sinon, `setVerificationToken(tokenId)` écrase l'ancien hash (ce qui invalide l'ancien lien) et renvoie le mail.
- Le controller retourne dans tous les cas (compte introuvable, verrouillé, déjà vérifié ou envoyé) la même réponse `200` générique.

### Routes & Rate Limiting (Inscription)

| Route | Protection / Rate Limit | Réponses |
| --- | --- | --- |
| `POST /auth/register` | Public — `@Throttle` **5 req / 60s** | `201` message générique + `requiresEmailVerification: true`, `400` (validation DTO ou politique mot de passe), `429` |
| `POST /auth/verify-email` | Public — `@Throttle` **10 req / 60s** | `200 { message, user }` + cookies, `400` (token manquant/invalide ou format DTO), `401` (token expiré ou introuvable), `403` si verrouillé (ou CSRF si cookie présent), `429` |
| `POST /auth/resend-verification` | Public — `@Throttle` **5 req / 60s** | `200` message générique, `400` si e-mail invalide, `429` |

### Pourquoi ce choix ? (Inscription)

- **Pourquoi exécuter `bcrypt.hash()` même quand l'e-mail existe déjà ?** Avec `saltRounds = 12`, un hachage `bcrypt` prend environ 200 à 300 ms parce qu'il répète le calcul 4 096 fois. Si on renvoyait l'erreur immédiatement sans hacher, la requête répondrait en ~2 ms sur un compte déjà existant contre ~250 ms sur un nouveau compte : quelqu'un pourrait deviner si une adresse e-mail est déjà inscrite simplement en mesurant le temps de réponse (*timing attack*).
- **Pourquoi renvoyer `201` générique au lieu de `409 Conflict` sur `/auth/register` ?** Pour empêcher l'énumération d'utilisateurs (recommandation OWASP) : l'API ne confirme jamais à une personne extérieure qu'une adresse e-mail donnée possède un compte sur Homee-z.
- **Pourquoi mettre un `jti` dans le JWT ET stocker son hash SHA-256 en base ?** Un JWT seul reste valide pendant ses 24 h même après le premier clic. En vérifiant puis en effaçant `sha256(jti)` dans `users.verification_token`, le lien ne peut servir qu'une seule fois. De plus, en cas de fuite de la base de données, l'attaquant ne récupère que le hash du `jti`, pas le JWT signé nécessaire pour valider le lien.

## 2. Connexion classique & Règles CNIL

### Déroulement côté Front & Validation (`LoginDto`)

- Côté Front (`front/app/login/page.tsx`), l'utilisateur saisit son e-mail et son mot de passe et soumet (`authApi.login({ email, password })` → `POST /auth/login`). Si la réponse contient `{ requiresTwoFactor: true, tempToken }`, l'interface bascule sur `TwoFactorStep` (sous-rubrique 5). Sinon, les cookies `httpOnly` sont posés et la page redirige vers `/dashboard`.
- Côté Back, `LoginDto` valide `@IsEmail()` et `@IsNotEmpty()` sur `email` et `password`.

### Chaîne de contrôles dans `LoginUserUseCase` (ordre exact)

1. **Normalisation e-mail** : `new Email(command.email)` ; en cas d'erreur de format, lève `InvalidCredentialsException` (`401`).
2. **Utilisateur inexistant** : exécute `passwordHasher.compare(command.password, '$2b$12$e80yq9w.Jsm45oIeF980e.fakeDummyHashForTimingAttackProtection')` pour garder le même temps de calcul qu'une vraie vérification bcrypt, puis lève `InvalidCredentialsException` (`401 Identifiants incorrects`).
3. **Compte verrouillé (`user.isLocked()`)** : vérifie si `lockedUntil !== null && lockedUntil.getTime() > Date.now()`. Si oui, calcule le nombre de minutes restantes (`Math.ceil((lockedUntil - now) / 60000)`) et lève `AccountLockedException` → `403`. Le mot de passe n'est pas testé pendant toute la durée du verrouillage.
4. **Vérification du mot de passe (`bcrypt.compare`)** : si le mot de passe est faux, appelle `user.recordFailedLogin(15, 5)`, qui incrémente `failedLoginAttempts` de 1 et, à partir de 5 échecs, fixe `lockedUntil = now + 15 minutes`, sauvegarde et lève `InvalidCredentialsException` (`401`).
5. **Vérification de l'e-mail (`user.isVerified`)** : si `false`, lève `EmailNotVerifiedException` → `403` (*« Veuillez confirmer votre adresse email avant de vous connecter »*).
6. **Succès des identifiants** : appelle `user.recordSuccessfulLogin()` (`failedLoginAttempts = 0`, `lockedUntil = null`), sauvegarde et retourne `{ userId, email, firstName, lastName, role, requiresTwoFactor: user.twoFactorEnabled, isPasswordExpired: user.isPasswordExpired(60) }`.

### Décision finale dans `AuthController.login`

- **Si `user.requiresTwoFactor` est `true`** : signe un JWT temporaire de **5 minutes** (`{ sub: user.userId, email: user.email, type: '2fa_pending' }`) et renvoie `{ requiresTwoFactor: true, tempToken, message }` sans créer de `UserSession` ni poser de cookies de session.
- **Sinon, si `user.isPasswordExpired` est `true`** (ancienneté de `passwordChangedAt` > **60 jours**, calculée par `Date.now() - passwordChangedAt.getTime() > 60 * 24 * 60 * 60 * 1000`) : lève `403 ForbiddenException` demandant de réinitialiser le mot de passe via « Mot de passe oublié ».
- **Sinon** : appelle `AuthSessionService.generateTokens(...)` + `setTokenCookies(...)` + `recordAuditLog(userId, 'LOGIN_SUCCESS', request)` et renvoie `{ message: 'Connexion réussie', user: { id, firstName, email, role, householdId: null } }`.

### Route & Rate Limiting (Connexion)

- `POST /auth/login` — Public, `@Throttle` **10 req / 60s** → `200`, `400` (format DTO invalide), `401` (identifiants incorrects), `403` (compte verrouillé 15 min, e-mail non vérifié, mot de passe expiré > 60 jours, ou CSRF si cookie présent), `429`.

### Pourquoi ce choix ? (Connexion)

- **Pourquoi tester `isPasswordExpired(60)` après la 2FA quand la 2FA est activée ?** Si on renvoyait « votre mot de passe a expiré » avant de demander le code TOTP, quelqu'un ayant deviné ou récupéré le mot de passe saurait immédiatement que le mot de passe est bon sans avoir le deuxième facteur.
- **Pourquoi combiner verrouillage en base (`5 essais` sur le compte) ET `@Throttle` (`10 req/min` par IP) ?** Le rate limiting par IP bloque un script automatisé qui envoie beaucoup de requêtes à la suite sur `/auth/login` depuis une même machine ; le compteur sur `User` bloque des tentatives réparties sur plusieurs adresses IP qui viseraient le même compte utilisateur.

## 3. Magic Link (connexion sans mot de passe)

Le Magic Link permet à un utilisateur dont le compte est déjà vérifié de se connecter via un lien envoyé par e-mail, sans saisir de mot de passe.

### Comment ça marche ? (Magic Link)

1. **Demande depuis `/login`** : l'utilisateur clique sur « Recevoir un lien de connexion par email », ce qui bascule `/login` sur `MagicLinkRequestStep` (`front/components/auth/MagicLinkSteps.tsx`). Il saisit son e-mail et appelle `authApi.requestMagicLink(email)` (`POST /auth/magic-link/request`), puis passe sur l'écran `MagicLinkSentStep` avec un bouton « Renvoyer le lien ».
2. **Traitement côté Back (`POST /auth/magic-link/request`)** : `MagicLinkRequestDto` valide `@IsEmail()` et `@IsNotEmpty()`. `AuthController.requestMagicLink` génère un `tokenId` (`randomUUID()`), signe un JWT valable **15 minutes** contenant `{ email: dto.email, type: 'magic_link', jti: tokenId }` et construit l'URL `${FRONTEND_URL}/auth/verify?token=${magicToken}`.
3. **Contrôles dans `RequestMagicLinkUseCase`** : vérifie que l'utilisateur existe (`UserNotFoundException`), qu'il n'est pas verrouillé (`!user.isLocked()`) et que son e-mail est déjà vérifié (`user.isVerified === true`, sinon `EmailNotVerifiedException`). Il appelle `user.setMagicLinkToken(tokenId)` qui enregistre `sha256(tokenId)` dans `user.magicLinkTokenHash` (écrasant tout lien précédent), sauvegarde et envoie l'e-mail (avec `escapeHtml()` sur prénom et URL). Le controller intercepte `UserNotFoundException`, `AccountLockedException` et `EmailNotVerifiedException` pour renvoyer systématiquement la même réponse `200` générique.
4. **Clic sur le lien (`/auth/verify?token=...`)** : la page `front/app/auth/verify/page.tsx` lit `token` dans la query string et appelle `authApi.verifyMagicLink(token)` (`POST /auth/magic-link/verify`, validé par `MagicLinkVerifyDto` `@IsString` + `@IsNotEmpty`). `AuthController.verifyMagicLink` vérifie la signature JWT et exige `payload.type === 'magic_link' && payload.email && payload.jti`. `VerifyMagicLinkUseCase` vérifie que le compte n'est pas verrouillé, appelle `user.consumeMagicLinkToken(payload.jti)` (`timingSafeEqual` contre `magicLinkTokenHash`, puis remet `magicLinkTokenHash = null`), appelle `user.recordSuccessfulLogin()` et sauvegarde. `AuthSessionService` crée la `UserSession`, pose les cookies `access_token` et `refresh_token`, journalise `LOGIN_SUCCESS`, et le front redirige vers `/dashboard` après 1,5 seconde.

### Routes & Rate Limiting (Magic Link)

| Route | Protection / Rate Limit | Réponses |
| --- | --- | --- |
| `POST /auth/magic-link/request` | Public — `@Throttle` **5 req / 60s** | `200` message générique, `400` si e-mail invalide, `429` |
| `POST /auth/magic-link/verify` | Public — `@Throttle` **10 req / 60s** | `200 { message, user }` + cookies, `400` (format DTO invalide), `401` si lien invalide/expiré/déjà utilisé, `429` |

### Pourquoi ce choix ? (Magic Link)

- **Exiger `user.isVerified === true` avant d'envoyer un Magic Link** : évite qu'un compte non vérifié puisse obtenir des cookies de session en contournant la confirmation d'inscription.
- **Usage unique + invalidation du lien précédent via `magicLinkTokenHash`** : un attaquant qui intercepterait un ancien lien ou tenterait de réutiliser un lien déjà cliqué est immédiatement bloqué.

## 4. Mot de passe oublié & Réinitialisation

### Demande de réinitialisation (`/forgot-password`)

1. Sur `front/app/forgot-password/page.tsx`, l'utilisateur saisit son e-mail → appelle `authApi.forgotPassword(email)` (`POST /auth/forgot-password`, validé par `ForgotPasswordDto`).
2. `AuthController.forgotPassword` génère `tokenId` (`randomUUID()`) et signe un JWT valable **15 minutes** contenant `{ email: dto.email, type: 'password_reset', jti: tokenId }`, avec l'URL `${FRONTEND_URL}/reset-password?token=${resetToken}`.
3. `RequestPasswordResetUseCase` vérifie que l'utilisateur existe et n'est pas verrouillé, enregistre `sha256(tokenId)` dans `user.passwordResetTokenHash` (`user.setPasswordResetToken(tokenId)`), sauvegarde et envoie l'e-mail.
4. Le controller journalise `PASSWORD_RESET_REQUESTED` et renvoie toujours le même message `200` générique, même en cas de `UserNotFoundException` ou `AccountLockedException`.

### Saisie du nouveau mot de passe (`/reset-password?token=...`)

Côté Front (`front/app/reset-password/page.tsx`), la page lit `token` dans l'URL, affiche `PasswordCriteria` en temps réel sous le champ mot de passe, vérifie que `password === confirmPassword` et désactive le bouton tant que `!token || !isPasswordValid(password)`. Elle appelle `authApi.resetPassword(token, password)` (`POST /auth/reset-password`, validé par `ResetPasswordDto` : `token` requis + `password` `@MinLength(12)`).

Ordre exact des opérations dans `ResetPasswordUseCase` et `AuthController.resetPassword` :

1. `AuthController.resetPassword` vérifie le JWT (`payload.type === 'password_reset' && payload.email && payload.jti`).
2. `ResetPasswordUseCase` charge l'utilisateur par `payload.email` et vérifie `user.hasValidPasswordResetToken(command.tokenId)` (`timingSafeEqual` contre `passwordResetTokenHash`) **sans encore le supprimer**.
3. Valide la politique de complexité (12 caractères, majuscule, minuscule, chiffre, spécial → `WeakPasswordException` sinon).
4. Compare avec le mot de passe actuel (`passwordHasher.compare(newPassword, user.passwordHash)`) → lève `PasswordReuseException` (`400`) si l'utilisateur essaie de remettre le même mot de passe.
5. Hashe le nouveau mot de passe (`bcrypt` avec `saltRounds = 12`), appelle `user.consumePasswordResetToken(tokenId)` (`passwordResetTokenHash = null`), puis `user.updatePassword(passwordHash)` (met à jour `passwordHash`, `passwordChangedAt = new Date()`, `updatedAt = new Date()`), ce qui remet à zéro le compteur des 60 jours.
6. Envoie un e-mail d'alerte (*« Alerte sécurité : Votre mot de passe a été modifié »*).
7. `AuthController.resetPassword` **révoque ensuite toutes les sessions actives de l'utilisateur** (`sessionRepository.revokeAllForUserExcept(userId)` sans exception) et journalise `PASSWORD_RESET_COMPLETED`.

### Modification du mot de passe depuis l'onglet Sécurité (`/parametres/securite`)

Depuis la carte `ChangePasswordCard` (`front/app/(protected)/parametres/securite/change-password-card.tsx`), un utilisateur déjà connecté peut changer son mot de passe après plusieurs vérifications d'identité :

1. **Vérifications côté Front** : saisie du mot de passe actuel (`currentPassword`), du nouveau mot de passe avec contrôle en direct des 4 critères (`PasswordCriteria`), de la confirmation identique (`newPassword === confirmPassword`), et du **code TOTP à 6 chiffres (`twoFactorCode`)** automatiquement affiché si la 2FA est activée sur le compte.
2. **Contrôles côté Back (`POST /auth/change-password`, `ChangePasswordUseCase`)** :
   - Protégé par `AuthGuard` et limité par `@Throttle` (**5 req / 60s**).
   - Vérifie que le compte n'est pas verrouillé (`!user.isLocked()`, sinon `403`).
   - Vérifie le mot de passe actuel via `bcrypt.compare` : s'il est faux, incrémente `failedLoginAttempts` (`recordFailedLogin()`, verrouillage 15 min au bout de 5 échecs) et renvoie `403`.
   - Si `user.twoFactorEnabled === true`, vérifie obligatoirement le `twoFactorCode` avec `OtplibTwoFactorService` (un code manquant ou faux incrémente aussi `failedLoginAttempts` et renvoie `400`).
   - Valide la politique de complexité (12 caractères, maj/min/chiffre/spécial → `400`) et interdit de remettre le mot de passe actuel (`PasswordReuseException` → `400`).
   - Met à jour le hash (`bcrypt` 12 salt rounds) et `passwordChangedAt`, remet les compteurs d'échecs à zéro et envoie un e-mail d'alerte sécurité.
   - `AuthController.changePassword` révoque toutes les **autres** sessions actives (`revokeAllForUserExcept(user.sub, user.sessionId)` pour garder l'appareil courant connecté) et journalise `PASSWORD_CHANGED` (`Mot de passe modifié` dans le journal d'activité).

### Routes & Rate Limiting (Mot de passe oublié & modification)

| Route | Protection / Rate Limit | Réponses |
| --- | --- | --- |
| `POST /auth/forgot-password` | Public — `@Throttle` **5 req / 60s** | `200` message générique, `400` si format e-mail invalide, `429` |
| `POST /auth/reset-password` | Public — `@Throttle` **10 req / 60s** | `200`, `400` (mot de passe faible, identique à l'actuel ou format DTO invalide), `401` (lien invalide/expiré/déjà utilisé), `404` (utilisateur introuvable), `429` |
| `POST /auth/change-password` | `AuthGuard` — `@Throttle` **5 req / 60s** | `200`, `400` (2FA invalide, MDP faible, réutilisé ou format DTO invalide), `401` (non authentifié), `403` (MDP actuel faux, compte verrouillé ou CSRF), `404` (utilisateur introuvable), `429` |

### Pourquoi ce choix ? (Mot de passe oublié)

- **Vérifier le `jti` avant la politique de mot de passe, mais ne le supprimer qu'après** : si l'utilisateur se trompe en tapant un mot de passe trop faible ou identique à l'ancien, il reçoit une erreur `400` explicite et peut réessayer avec le même lien sans devoir redemander un e-mail. Dès que le changement réussit, le `jti` est supprimé de la base de données pour que le lien ne puisse plus être réutilisé.
- **Révoquer toutes les sessions actives après un reset** : si le reset fait suite à une compromission du compte ou à un mot de passe expiré/oublié, toutes les anciennes sessions ouvertes sur d'autres appareils sont invalidées immédiatement.

## 5. Double authentification (2FA TOTP)

La 2FA génère des codes temporaires à 6 chiffres (fenêtre TOTP de 30 secondes) via `otplib` et des QR Codes via `qrcode` (`OtplibTwoFactorService`).

### Comment ça marche ? (2FA)

1. **Génération du secret & QR Code (`POST /auth/2fa/generate`)** : protégé par `AuthGuard`, appelé depuis `TwoFactorPromptStep` (`front/components/auth/TwoFactorPromptStep.tsx`) ou `SecurityCard` sur `/parametres/securite` (`front/app/(protected)/parametres/securite/security-card.tsx`). `GenerateTwoFactorUseCase` génère un secret TOTP aléatoire (`otplib.generateSecret()`), le chiffre en AES-256-GCM via `user.setPendingTwoFactorSecret(secret)` (stocké dans `users.two_factor_pending_secret`, tandis que `twoFactorEnabled` reste `false`), génère l'URI `otpauth://` avec l'émetteur `'Homee-z'` et renvoie `{ secret, qrCodeUrl }` (Data URL PNG).
2. **Activation définitive (`POST /auth/2fa/enable`)** : protégé par `AuthGuard`, validé par `EnableTwoFactorDto` (`code` `@Length(6, 6)`). `EnableTwoFactorUseCase` déchiffre `user.getPendingTwoFactorSecret()` et vérifie le code à 6 chiffres avec `otplib.verifySync()`. Si valide, il appelle `user.enableTwoFactor(pendingSecret)` qui chiffre et écrit le secret dans `users.two_factor_secret`, passe `twoFactorEnabled = true`, remet `twoFactorPendingSecret = null`, envoie un e-mail d'alerte (*« Alerte sécurité : Double authentification activée »*), et `TwoFactorController.enable` journalise `2FA_ENABLED`.
3. **Validation lors d'une connexion (`POST /auth/2fa/authenticate`)** : côté front, `TwoFactorStep` (`front/components/auth/TwoFactorStep.tsx`) n'autorise que 6 chiffres (`replace(/\D/g, '').slice(0, 6)`) et appelle `authApi.authenticateTwoFactor(tempToken, code)`. `TwoFactorController.authenticate` accepte soit `dto.tempToken` (login classique), soit le cookie `httpOnly` `2fa_pending` (retour Google OAuth), vérifie la signature JWT et exige `payload.type === '2fa_pending'`. `AuthenticateTwoFactorUseCase` vérifie `!user.isLocked()` (`403` si verrouillé), déchiffre `user.getTwoFactorSecret()` et valide le code TOTP. Si le code est faux, il appelle `user.recordFailedLogin()`, sauvegarde et lève `InvalidTwoFactorCodeException` (`401`) : les codes 2FA erronés comptent donc dans le verrouillage CNIL après 5 échecs. Si le code est valide, il appelle `recordSuccessfulLogin()`, `TwoFactorController` vérifie `user.isPasswordExpired` (60 jours — si expiré, efface `2fa_pending` et renvoie `403`), sinon efface `2fa_pending`, crée la `UserSession`, pose `access_token` + `refresh_token` et journalise `LOGIN_SUCCESS`.
4. **Désactivation (`POST /auth/2fa/disable`)** : protégé par `AuthGuard`, validé par `DisableTwoFactorDto` (`code` `@Length(6, 6)`). `DisableTwoFactorUseCase` exige un code TOTP valide vérifié contre `getTwoFactorSecret()` avant d'appeler `user.disableTwoFactor()` (`twoFactorEnabled = false`, `twoFactorSecret = null`, `twoFactorPendingSecret = null`), puis journalise `2FA_DISABLED`.

### Chiffrement AES-256-GCM (`back/src/domain/utils/two-factor-cipher.ts`)

- Clé de 32 octets dérivée par `sha256(TWO_FACTOR_ENCRYPTION_KEY)`.
- Vecteur d'initialisation aléatoire de 12 octets (`randomBytes(12)`) à chaque chiffrement.
- Format stocké en base : `enc:v1:<ivHex>:<tagHex>:<encryptedHex>`.
- En production (`NODE_ENV === 'production'`), `AuthModule` refuse de démarrer si `TWO_FACTOR_ENCRYPTION_KEY` manque, et `decryptTwoFactorSecret()` rejette tout secret qui ne commence pas par `enc:v1:`.

### Routes & Rate Limiting (2FA)

| Route | Protection / Rate Limit | Réponses |
| --- | --- | --- |
| `POST /auth/2fa/authenticate` | Public (`tempToken` ou cookie `2fa_pending`) — `@Throttle` **10 req / 60s** | `200 { message, user }` + cookies, `400` (format code 6 chiffres invalide), `401` (token expiré ou code faux), `403` (compte verrouillé ou CSRF), `429` |
| `POST /auth/2fa/generate` | `AuthGuard` — global **100 req / 60s** | `200 { secret, qrCodeUrl }`, `401` (non authentifié), `403` (CSRF si cookie sans `X-Requested-With`), `404` (utilisateur introuvable), `429` |
| `POST /auth/2fa/enable` | `AuthGuard` — global **100 req / 60s** | `200`, `400` (code invalide ou format DTO), `401` (non authentifié), `403` (CSRF), `404` (utilisateur introuvable), `429` |
| `POST /auth/2fa/disable` | `AuthGuard` — global **100 req / 60s** | `200`, `400` (code invalide ou format DTO), `401` (non authentifié), `403` (CSRF), `404` (utilisateur introuvable), `429` |

### Pourquoi ce choix ? (2FA)

- **Chiffrement symétrique AES-256-GCM plutôt que hachage** : un secret TOTP doit pouvoir être relu en clair par le serveur toutes les 30 secondes pour vérifier les codes à 6 chiffres générés par l'application de l'utilisateur. Le chiffrer avec une clé stockée dans les variables d'environnement protège les secrets en cas de fuite de la base de données seule.
- **Double colonne `two_factor_pending_secret` / `two_factor_secret`** : empêche qu'une activation abandonnée avant validation ne bloque l'accès au compte.

## 6. Connexion Google OAuth2

### Comment ça marche ? (Google OAuth2)

1. **Déclenchement (`GET /auth/google`)** : le bouton `GoogleButton` (`front/components/auth/GoogleButton.tsx`) navigue vers `${NEXT_PUBLIC_API_URL}/auth/google`. `GoogleAuthGuard` active Passport (`GoogleStrategy`, `passport-google-oauth20`, scopes `['email', 'profile']`, `callbackURL: GOOGLE_CALLBACK_URL || 'http://localhost:3001/auth/google/callback'`). En production (`NODE_ENV === 'production'`), `GoogleStrategy` lève une erreur dès le démarrage si `GOOGLE_CLIENT_ID` ou `GOOGLE_CLIENT_SECRET` manquent (en dev uniquement, des valeurs factices permettent de démarrer le serveur sans configurer OAuth).
2. **Vérification du profil Google (`GoogleStrategy.validate()`)** : récupère `emails[0]`, `name.givenName`, `name.familyName` et `photos[0].value`. Contrôle impérativement que l'adresse e-mail est vérifiée chez Google (`primaryEmail.verified === true || profile._json?.email_verified === true`), sinon rejette avec `401`.
3. **Logique métier (`LoginWithGoogleUseCase`)** : si le compte n'existe pas encore, génère un mot de passe aléatoire (`randomBytes(32).toString('hex') + 'A1!'`) hashé en bcrypt et crée l'utilisateur avec `isVerified: true`, `role: 'member'`, `twoFactorEnabled: false` et l'avatar Google. Si le compte existe et est verrouillé (`user.isLocked()`), lève `AccountLockedException` (le callback redirige vers `${FRONTEND_URL}/login?error=oauth_failed`). Si le compte existe mais n'est pas encore vérifié (`!user.isVerified`), génère un nouveau mot de passe aléatoire de 32 octets et le hashe dans `passwordHash`, appelle `user.disableTwoFactor()`, remet `magicLinkTokenHash = null` et `passwordResetTokenHash = null`, puis appelle `user.verifyEmail()`. Si `avatarUrl` est vide, renseigne l'avatar Google.
4. **Redirection finale (`AuthController.googleAuthRedirect`)** : si `user.requiresTwoFactor` est `true`, signe un JWT `2fa_pending` (5 minutes), le place dans un cookie `httpOnly` `2fa_pending` (`maxAge: 5 * 60 * 1000`, `sameSite: 'lax'`, `secure: isProd`, `path: '/'`) et redirige vers `${FRONTEND_URL}/login?twoFactor=1` (la page `/login` détecte `twoFactor=1` et ouvre directement `TwoFactorStep`). Sinon, crée la `UserSession`, pose `access_token` + `refresh_token`, journalise `LOGIN_SUCCESS`, et redirige vers `${FRONTEND_URL}/dashboard`.

### Routes (Google OAuth2)

| Route | Protection | Réponses |
| --- | --- | --- |
| `GET /auth/google` | `GoogleAuthGuard` — global **100 req / 60s** | `302` vers Google, `429` |
| `GET /auth/google/callback` | `GoogleAuthGuard` — global **100 req / 60s** | `302` vers `/dashboard`, `/login?twoFactor=1` ou `/login?error=oauth_failed`, `401` (e-mail Google non vérifié), `429` |

### Pourquoi ce choix ? (Google OAuth2)

- **Supprimer mot de passe, 2FA et tokens en attente quand `!user.isVerified`** : si quelqu'un a créé un compte avec l'e-mail de la victime avant elle (en choisissant un mot de passe qu'il connaît mais sans pouvoir valider le mail), une connexion ultérieure de la vraie propriétaire via Google aurait sinon activé le compte tout en laissant le mot de passe de cette personne encore valide. Cette remise à zéro garantit que seul le propriétaire du compte Google peut se connecter.
- **Passer la 2FA Google par un cookie `httpOnly` `2fa_pending` plutôt que par l'URL** : évite qu'un `tempToken` JWT se retrouve dans l'historique navigateur, le `Referer` ou les logs Nginx.

## 7. Sessions actives, Refresh Token & Journal d'audit

### Modèle en base (`user_sessions` & `security_audit_logs`)

- **`user_sessions` (`UserSessionOrmEntity`)** : `id` (`uuid` PK), `user_id` (`uuid` indexé, FK vers `users` avec `onDelete: 'CASCADE'`), `user_agent` (`text`), `ip_address` (`varchar`), `is_revoked` (`boolean`, défaut `false`), `created_at` (`timestamptz`), `last_active_at` (`timestamptz`).
- **`security_audit_logs` (`SecurityAuditLogOrmEntity`)** : `id` (`uuid` PK), `user_id` (`uuid` indexé), `action` (`varchar`), `ip_address` (`varchar`), `user_agent` (`text`), `created_at` (`timestamptz`).
- **Les 10 types d'actions tracées (`SecurityAction`)** : `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`, `2FA_ENABLED`, `2FA_DISABLED`, `PASSWORD_RESET_REQUESTED`, `PASSWORD_RESET_COMPLETED`, `PASSWORD_CHANGED`, `SESSION_REVOKED`, `ALL_OTHER_SESSIONS_REVOKED`.

### Création des jetons, Rotation, Déconnexion & Profil

- **Création des jetons & cookies (`AuthSessionService`)** : crée une `UserSession` (`id = randomUUID()`) avec l'IP et le `User-Agent` de la requête. Signe **`access_token`** avec **`JWT_SECRET`** (`expiresIn: '15m'`, payload `{ sub, email, firstName, role, householdId, sessionId, type: 'access' }`) et **`refresh_token`** avec **`JWT_REFRESH_SECRET`** (`expiresIn: '7d'`, payload `{ sub, sessionId, type: 'refresh' }`). Pose les cookies avec `{ httpOnly: true, secure: NODE_ENV === 'production', sameSite: 'lax', path: '/' }` (`maxAge`: 15 min pour `access_token`, 7 jours pour `refresh_token`).
- **Rotation & Détection de vol (`POST /auth/refresh`)** : vérifie `request.cookies['refresh_token']` avec `JWT_REFRESH_SECRET` et exige `payload.type === 'refresh' && payload.sub && payload.sessionId`. Charge `session = await sessionRepository.findById(payload.sessionId)` : si absente ou `session.userId !== payload.sub`, renvoie `401`. Si **`session.isRevoked === true`**, cela veut dire qu'un refresh token déjà utilisé vient d'être renvoyé (vol de token probable) : le serveur appelle **`sessionRepository.revokeAllForUserExcept(payload.sub)`** (révoque **toutes** les sessions de l'utilisateur) et renvoie `401`. Sinon, il révoque `session.id`, vérifie l'utilisateur via `RefreshTokenUseCase` (`!user.isLocked()`), puis génère une nouvelle session et un nouveau couple de cookies.
- **Déconnexion (`POST /auth/logout` + page `/logout`)** : extrait `sessionId` et `userId` depuis `refresh_token` (sinon depuis `access_token` en cookie ou `Authorization: Bearer`), révoque `sessionId` en base, enregistre `LOGOUT` dans `security_audit_logs` et efface `access_token`, `refresh_token` et `2fa_pending` via `res.clearCookie` avec les mêmes options exactes (`httpOnly`, `secure`, `sameSite: 'lax'`, `path: '/'`).
- **Interface Sécurité (`SecurityCard` sur `/parametres/securite`)** : la page `front/app/(protected)/parametres/securite/page.tsx` regroupe `SecurityCard` (`security-card.tsx`) et `DeleteAccountCard` (`delete-account-card.tsx`), avec navigation entre `Profil`, `Sécurité` et `Foyer`. `SecurityCard` charge `authApi.getMe()`, `authApi.getSessions()` et `authApi.getSecurityLogs()`. Elle affiche chaque session avec icône desktop/mobile déduite du `User-Agent`, libellé lisible (`Chrome sur macOS`, `Safari sur iPhone`...), date, IP et badge `Session actuelle` (`isCurrent`), avec action pour déconnecter une session (`DELETE /auth/sessions/:id`) ou toutes les autres (`DELETE /auth/sessions/other`), ainsi que le journal d'audit traduit en français (`ACTION_LABELS`).

### Routes (Sessions & Audit)

| Route | Protection | Réponses |
| --- | --- | --- |
| `POST /auth/refresh` | Cookie `refresh_token` — global **100 req / 60s** | `200` + nouveaux cookies, `401` (refresh token manquant/révoqué/expiré), `403` (CSRF), `429` |
| `POST /auth/logout` | Public (lit cookie/Bearer si présent) — global **100 req / 60s** | `200 { message: 'Déconnexion réussie' }`, `403` (CSRF si cookie sans `X-Requested-With`), `429` |
| `GET /auth/me` | `AuthGuard` — global **100 req / 60s** | `200 { id, email, firstName, lastName, role, householdId, twoFactorEnabled }`, `401` (non authentifié), `429` |
| `GET /auth/sessions` | `AuthGuard` — global **100 req / 60s** | `200 UserSessionView[]`, `401` (non authentifié), `429` |
| `DELETE /auth/sessions/other` | `AuthGuard` — global **100 req / 60s** | `200 { message }`, `401` (non authentifié), `403` (CSRF), `429` |
| `DELETE /auth/sessions/:id` | `AuthGuard` — global **100 req / 60s** | `200`, `401` (non authentifié), `403` (session d'un autre utilisateur ou CSRF), `404` (session introuvable), `429` |
| `GET /auth/security-logs` | `AuthGuard` — global **100 req / 60s** | `200 SecurityAuditLogView[]`, `401` (non authentifié), `429` |

### Pourquoi ce choix ? (Sessions & Audit)

- **Pourquoi `clearCookie` doit recevoir exactement `{ httpOnly, secure, sameSite: 'lax', path: '/' }` ?** Selon la spec HTTP/navigateur, un cookie posé avec certains attributs (`path`, `sameSite`, `secure`) peut être ignoré lors du `clearCookie` si ces options ne correspondent pas.
- **Pourquoi `AuthController.me` lit `dbUser` en base au lieu de renvoyer juste le payload du JWT ?** Pour refléter l'état réel et à jour en base (notamment `twoFactorEnabled`, `firstName`, `lastName`) même si le JWT date de plusieurs minutes.

## 8. Sécurité transverse (AuthGuard, CSRF, CORS, CSP & Headers)

Ces mécanismes protègent l'ensemble de l'API NestJS et du front Next.js, au-delà des seules routes `/auth`.

### `AuthGuard` (`back/src/infrastructure/frameworks/nest/guards/auth.guard.ts`)

1. Extrait le token depuis `request.cookies['access_token']`, ou à défaut depuis `Authorization: Bearer <token>`.
2. Vérifie la signature avec `JWT_SECRET`.
3. Vérifie que `payload.type` est absent ou égal à `'access'` (bloque explicitement `'refresh'`, `'2fa_pending'`, `'magic_link'`, `'password_reset'`, `'email_verification'`).
4. Si `USER_SESSION_REPOSITORY` est injecté (`@Optional()`), exige `payload.sessionId` et vérifie en base que la session existe, n'est pas révoquée (`!session.isRevoked`) et appartient à `payload.sub`.
- Le même contrôle de session active en base est effectué dans `MessagesGateway` (`back/src/infrastructure/frameworks/nest/messages/messages.gateway.ts`) lors de la connexion WebSocket (`/messages`).

### Middleware CSRF (`back/src/infrastructure/frameworks/nest/middleware/csrf.middleware.ts`)

Branché globalement dans `main.ts` (`app.use(csrfProtectionMiddleware)`) :

- Sur toute méthode mutante (`POST`, `PUT`, `PATCH`, `DELETE`), si un cookie `access_token`, `refresh_token` ou `2fa_pending` est présent dans `req.cookies`, le middleware exige `req.headers['x-requested-with'] === 'XMLHttpRequest'`.
- Sinon, renvoie immédiatement `403 { statusCode: 403, message: 'En-tête CSRF manquant ou invalide' }`.
- Côté front, `request()` (`front/lib/api/api.client.ts`) et le refresh serveur de `front/proxy.ts` ajoutent systématiquement `"X-Requested-With": "XMLHttpRequest"`.

**Pourquoi ce choix ?** Un formulaire HTML classique (`<form action="..." method="POST">`) envoyé depuis un site tiers enverrait automatiquement les cookies de session si le navigateur ne le bloquait pas, mais un `<form>` ne peut pas ajouter un en-tête HTTP personnalisé comme `X-Requested-With`. Quant à une requête JavaScript `fetch` envoyée depuis un autre domaine, elle déclenche automatiquement une requête préalable de vérification (`OPTIONS`) envoyée par le navigateur, qui est refusée par notre configuration CORS.

### CORS, Helmet & Validation globale (`back/src/main.ts`)

- `app.set('trust proxy', 1)` : permet de lire le vrai protocole HTTPS et la vraie IP derrière Nginx.
- `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })` : pose les headers de sécurité HTTP standards.
- **CORS** : `allowedOrigins` contient `process.env.FRONTEND_URL`, plus `localhost:3000/3001/3002` et `127.0.0.1:3000` **uniquement si `NODE_ENV !== 'production'`**. Toute autre origine reçoit `callback(null, false)` (refus réel). `allowedHeaders` inclut `Content-Type`, `Authorization`, `Cookie`, `X-Requested-With`.
- `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` : rejette tout champ inconnu (`400`).

### CSP dynamique avec identifiant aléatoire par requête (`nonce`) & Headers Front

- **`front/proxy.ts`** : matcher global `["/((?!_next/static|_next/image|favicon.ico).*)"]`. À chaque requête, il génère un identifiant aléatoire à usage unique appelé `nonce` (un UUID encodé en base64) et pose l'en-tête `Content-Security-Policy` (`default-src 'self'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'` + `'unsafe-eval'` hors prod + `https://plausible.io` si activé, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob: https:`, `font-src 'self' data:`, `connect-src 'self' ${apiUrl} ${wsUrl}` + `https://plausible.io` si activé). `front/app/layout.tsx` lit `x-nonce` via `headers()` et le passe au `<Script nonce={nonce} ... />` de Plausible. Sur les préfixes protégés (`/budget`, `/chat`, `/corvees`, `/courses`, `/dashboard`, `/parametres`, `/rappels`, `/recettes`, `/foyer`), il garde la redirection vers `/login` si aucun cookie et le refresh serveur vers `${process.env.API_URL}/auth/refresh` (avec `"x-requested-with": "XMLHttpRequest"`) si seul `refresh_token` est présent.
- **`front/next.config.ts`** : `poweredByHeader: false` (supprime `X-Powered-By: Next.js`), et ajoute sur `/:path*` les headers `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, et `Strict-Transport-Security: max-age=31536000; includeSubDomains` lorsque `NODE_ENV === 'production'`.

### Renforcement du module `Users` (`/users/me`)

- **Changement d'e-mail (`PATCH /users/me`, `UpdateProfileUsecase` + `UsersController.update`)** : si le nouvel e-mail diffère de l'actuel, exige `currentPassword` validé par `bcrypt.compare` (`403` sinon), repasse `isVerified = false` et `verificationToken = null`, révoque toutes les autres sessions actives (`revokeAllForUserExcept(user.sub, user.sessionId)`), et envoie un nouvel e-mail de vérification à la nouvelle adresse.
- **Suppression de compte (`DELETE /users/me`, `DeleteAccountUsecase` + `DeleteAccountCard`)** : exige `currentPassword` (`403` sinon), supprime toutes les sessions (`sessions.deleteAllForUser(userId)`), supprime l'utilisateur, et efface `access_token`, `refresh_token` et `2fa_pending`.

## Tests vérifiés

- **Backend (`cd back && npm test`)** : **61/61 suites passantes, 232/232 tests passants** (entités `User`, `UserSession`, `SecurityAuditLog`, use cases auth/2FA/sessions/audit/users/change-password, `AuthGuard`, `AuthController`, `UsersController`).
- **Frontend (`cd front && npm test`)** : **1/1 suite passante, 4/4 tests passants** (`api.client.spec.ts`).

## 💡 Points d'Attention & Résolutions Techniques

- **Exceptions Auth vs `GlobalExceptionFilter`** : les exceptions de `auth.exceptions.ts` héritaient à l'origine de `Error`, ce qui risquait de renvoyer des `500` si elles n'étaient pas attrapées. Elles héritent désormais de `DomainError` (`400`), `ConflictError` (`409`) ou `NotFoundError` (`404`).
- **Séparation `JWT_SECRET` / `JWT_REFRESH_SECRET` & `payload.type`** : auparavant, access et refresh tokens partageaient le même secret. Désormais `AuthSessionService` signe le refresh token avec `JWT_REFRESH_SECRET`, et `AuthGuard` refuse tout jeton dont `type !== 'access'`.
- **`AuthGuard` avec `@Optional()` sur `sessionRepository`** : permet aux tests unitaires des autres modules qui instancient `AuthGuard` avec seulement `JwtService` de continuer à fonctionner, tout en activant le contrôle de session en base dans l'application réelle (`AuthModule`).
- **Dates en `timestamptz` dans `UserOrmEntity`** : `password_changed_at`, `locked_until`, `created_at` et `updated_at` utilisent `type: 'timestamptz'` pour éviter tout décalage horaire entre conteneurs UTC et fuseau local sur le verrouillage 15 min et l'expiration 60 jours.
- **Masquage des tokens dans les logs dev (`NodemailerMailSender`)** : lorsque `MAIL_HOST` n'est pas configuré, le HTML affiché en console remplace automatiquement les paramètres `?token=...` par `?token=[REDACTED]`.
