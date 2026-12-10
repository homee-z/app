import { expect, test } from '@playwright/test';
import { loginAs } from './accounts';

// Parcours rappels (Lyly). Pas tagué @prod : il crée des données.
loginAs('admin');

test('créer un rappel puis le supprimer', async ({ page }) => {
  const title = `Rappel E2E ${Date.now()}`;

  await page.goto('/rappels');
  await page.getByRole('button', { name: 'Nouveau rappel' }).click();

  const form = page.getByRole('dialog', { name: 'Nouveau rappel' });
  await form.getByLabel('Rappel').fill(title);
  await form.getByRole('button', { name: 'Créer le rappel' }).click();
  await expect(form).toBeHidden();

  const row = page.getByRole('button', { name: `Modifier le rappel « ${title} »` });
  await expect(row).toBeVisible();

  // Nettoyage : on supprime ce qu'on a créé.
  await row.click();
  await page.getByRole('dialog', { name: 'Modifier le rappel' }).getByRole('button', { name: 'Supprimer' }).click();
  await page.getByRole('dialog', { name: 'Supprimer ce rappel ?' }).getByRole('button', { name: 'Supprimer' }).click();
  await expect(row).toBeHidden();
});
