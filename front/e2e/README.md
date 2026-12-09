# Tests E2E (Playwright)

Playwright pilote un vrai navigateur : il clique, remplit les champs et vérifie l'affichage, en passant par le front, le back et la base.

## Lancer les tests en local

1. Lancer l'appli : `docker compose up -d` (à la racine).
2. Une seule fois, dans `front/` :
   - installer le navigateur : `npx playwright install chromium`
   - créer `front/.env.e2e` (ignoré par git) avec deux comptes de votre base locale :
     ```
     E2E_BASE_URL=http://localhost:3000
     E2E_ADMIN_EMAIL=...      # admin de son foyer par défaut
     E2E_ADMIN_PASSWORD=...
     E2E_GUEST_EMAIL=...      # rôle « Invité » dans son foyer par défaut
     E2E_GUEST_PASSWORD=...
     ```
     Les comptes ne doivent pas avoir la 2FA activée.
3. Lancer :
   - `npm run e2e` : tous les tests
   - `npm run e2e:ui` : interface pour voir les tests tourner pas à pas
   - `npx playwright show-report` : rapport du dernier passage (captures et traces des tests en échec)

Si une page met du temps la première fois, c'est le front en dev qui la compile.

## Lancer les tests sur la prod

`npm run e2e:prod` lance seulement les tests tagués `@prod`, avec les comptes de `front/.env.e2e.prod` (même format, `E2E_BASE_URL=https://home-ez.app`, comptes de test créés en prod).

Un test n'est tagué `@prod` que s'il ne crée ni ne modifie rien (ou s'il annule tout ce qu'il fait).

## Ajouter ses tests

- Un fichier par parcours dans `front/e2e/`, nommé `xxx.spec.ts`. Exemples : `reminders.spec.ts`, `guest.spec.ts`.
- En haut du fichier, `loginAs('admin')` ou `loginAs('guest')` : les tests tournent déjà connectés. La connexion est faite une seule fois pour tous les tests (`auth.setup.ts`), pour ne pas bloquer le compte.
- Chercher les éléments comme un utilisateur : `getByRole('button', { name: 'Créer le rappel' })`, `getByLabel('Rappel')`. Éviter les classes CSS.
- Un test qui crée quelque chose le supprime à la fin, et utilise un titre unique (`Rappel E2E ${Date.now()}`).
- Pour générer un test en cliquant dans l'appli : `npx playwright codegen http://localhost:3000`.

Les tests E2E ne tournent pas dans la CI (il faudrait lancer toute l'appli) : lancez-les avant de pousser.
