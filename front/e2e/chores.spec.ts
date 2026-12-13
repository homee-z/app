import { expect, test } from '@playwright/test';
import { loginAs } from './accounts';

// Parcours corvées (Elias). Pas tagué @prod : il crée des données.
loginAs('admin');

// Bandeau cookies déjà accepté : sinon, il recouvre les boutons des fenêtres.
test.beforeEach(({ page }) =>
  page.addInitScript(() => localStorage.setItem('homeez-cookie-consent', 'acknowledged')),
);

test('créer une corvée, la passer en « En cours », puis la supprimer', async ({ page }) => {
  const name = `Corvée E2E ${Date.now()}`;
  // Les colonnes du kanban, et la carte de la corvée dans une colonne.
  const column = (status: string) => page.getByRole('region', { name: status, exact: true });
  // Chaque carte existe en deux versions (bureau et mobile) : on garde celle qui est affichée.
  const cardIn = (status: string) =>
    column(status).getByLabel(`Modifier « ${name} »`, { exact: true }).filter({ visible: true });

  await page.goto('/corvees');
  await page.getByRole('button', { name: '+ Ajouter' }).click();

  const form = page.getByRole('dialog', { name: 'Nouvelle corvée' });
  await form.getByLabel('Nom').fill(name);
  await form.getByRole('button', { name: 'Créer la corvée' }).click();
  await expect(form).toBeHidden();
  await expect(cardIn('À faire')).toBeVisible();

  // On glisse la carte d'une colonne à l'autre. On attend la réponse du back :
  // la carte bouge à l'écran avant que le changement soit enregistré.
  const saved = page.waitForResponse((res) => res.request().method() === 'PATCH' && res.url().includes('/chores/'));
  await cardIn('À faire').hover();
  await page.mouse.down();
  await column('En cours').hover({ force: true });
  await column('En cours').hover({ force: true });
  await page.mouse.up();
  expect((await saved).ok()).toBe(true);

  // Après rechargement, la corvée est toujours dans la bonne colonne.
  await page.reload();
  await expect(cardIn('En cours')).toBeVisible();
  await expect(cardIn('À faire')).toHaveCount(0);

  await cardIn('En cours').click();
  await page.getByRole('dialog', { name: 'Modifier la corvée' }).getByRole('button', { name: 'Supprimer' }).click();
  await page.getByRole('dialog', { name: 'Supprimer la corvée ?' }).getByRole('button', { name: 'Supprimer' }).click();
  await expect(page.getByText('Corvée supprimée')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Corvées', level: 1 })).toBeVisible();
  await expect(page.getByText(name)).toHaveCount(0);
});
