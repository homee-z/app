import { expect, test as setup } from '@playwright/test';
import { ACCOUNTS, sessionFile, type AccountName } from './accounts';

// On se connecte une seule fois par compte, puis tous les tests réutilisent la session.
// Ça évite de bloquer le compte (5 essais ratés) ou de déclencher la limite de requêtes.
for (const name of Object.keys(ACCOUNTS) as AccountName[]) {
  // Tagué @prod pour tourner aussi avec `npm run e2e:prod` (qui ne garde que les tests @prod).
  setup(`connexion ${name} @prod`, async ({ page }) => {
    const { email, password } = ACCOUNTS[name];
    setup.skip(!email || !password, `Compte ${name} non renseigné dans .env.e2e`);

    await page.goto('/login');
    await page.getByLabel('Adresse email').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await page.waitForURL('**/dashboard');
    await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible();
    await page.context().storageState({ path: sessionFile(name) });
  });
}
