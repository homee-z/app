import { expect, test } from '@playwright/test';
import { ACCOUNTS } from './accounts';

// Parcours authentification (Karen).
const WRONG_PASSWORD_EMAIL =
  process.env.E2E_WRONG_PASSWORD_EMAIL ?? 'e2e-wrong-pw@home-ez.test';

test('un mauvais mot de passe affiche une erreur', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Adresse email').fill(WRONG_PASSWORD_EMAIL);
  await page.getByLabel('Mot de passe').fill('MauvaisMotDePasse123!');
  await page.getByRole('button', { name: 'Se connecter' }).click();

  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test('une inscription avec un mot de passe trop faible est refusée', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Prénom').fill('Test');
  await page.getByLabel('Nom', { exact: true }).fill('E2E');
  await page.getByLabel('Adresse email').fill(`e2e-weak-${Date.now()}@home-ez.test`);
  await page.getByLabel('Mot de passe').fill('abc');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Créer mon compte' }).click();

  await expect(page.getByRole('main').getByRole('alert')).toContainText(/mot de passe/i);
  await expect(page).toHaveURL(/\/register/);
});

test('la déconnexion renvoie vers la page de connexion', async ({ page }) => {
  const { email, password } = ACCOUNTS.admin;
  test.skip(!email || !password, 'Compte admin non renseigné dans .env.e2e');

  await page.goto('/login');
  await page.getByLabel('Adresse email').fill(email!);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();

  await page.waitForURL('**/dashboard');
  await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible();

  await page.getByRole('button', { name: 'Mon compte' }).click();
  await page.getByRole('button', { name: 'Déconnexion' }).click();

  await page.waitForURL('**/login');
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible();
});

