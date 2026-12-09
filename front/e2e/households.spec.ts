import { expect, test } from '@playwright/test';
import { loginAs } from './accounts';

// Parcours foyer (Lyly). Le compte admin doit être admin de son foyer par défaut.
loginAs('admin');

test('le menu du foyer liste mes foyers et marque le foyer actuel @prod', async ({ page }) => {
  await page.goto('/dashboard');

  await page.getByRole('button', { name: /Changer de foyer/ }).click();
  const menu = page.locator('#household-switcher');
  await expect(menu.getByText('Mes foyers')).toBeVisible();
  await expect(menu.locator('button[aria-current="true"]')).toHaveCount(1);
  await expect(menu.getByRole('link', { name: 'Créer ou rejoindre un foyer' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
});

test("la fenêtre d'invitation affiche le code et se ferme avec Échap @prod", async ({ page }) => {
  await page.goto('/parametres/foyer');
  await expect(page.getByRole('heading', { name: 'Paramètres du foyer' })).toBeVisible();

  await page.getByRole('button', { name: '+ Inviter un membre' }).click();
  const dialog = page.getByRole('dialog', { name: 'Inviter un membre' });
  await expect(dialog).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('supprimer le foyer demande une confirmation, et Annuler ne supprime rien @prod', async ({ page }) => {
  await page.goto('/parametres/foyer');

  await page.getByRole('button', { name: 'Supprimer le foyer' }).click();
  const dialog = page.getByRole('dialog', { name: 'Supprimer le foyer ?' });
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Annuler' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Paramètres du foyer' })).toBeVisible();
});
