import { expect, test } from '@playwright/test';
import { loginAs } from './accounts';

// Parcours événements (Elias). Pas tagué @prod : il crée des données.
loginAs('admin');

// Bandeau cookies déjà accepté : sinon, il recouvre les boutons des fenêtres.
test.beforeEach(({ page }) =>
  page.addInitScript(() => localStorage.setItem('homeez-cookie-consent', 'acknowledged')),
);

test('créer un événement et le voir dans le calendrier du dashboard', async ({ page }) => {
  const name = `Événement E2E ${Date.now()}`;

  await page.goto('/dashboard');
  await page.getByRole('button', { name: '+ Événement' }).click();

  // Par défaut, l'événement est prévu aujourd'hui.
  const form = page.getByRole('dialog', { name: 'Nouvel événement' });
  await form.getByLabel('Nom').fill(name);
  await form.getByRole('button', { name: 'Créer l’événement' }).click();
  await expect(form).toBeHidden();

  // Vue « Jour » : la vue « Mois » n'affiche que 2 éléments par jour, l'événement pourrait y être caché.
  const calendar = page.getByRole('region', { name: 'Calendrier' });
  const inCalendar = calendar.getByRole('button', { name });
  await calendar.getByRole('radio', { name: 'Jour' }).click();
  await expect(inCalendar).toBeVisible();

  // Après rechargement, l'événement est toujours là : il est bien enregistré.
  await page.reload();
  await calendar.getByRole('radio', { name: 'Jour' }).click();
  await expect(inCalendar).toBeVisible();

  // Nettoyage : on supprime ce qu'on a créé.
  await inCalendar.click();
  await page.getByRole('dialog', { name: 'Modifier l’événement' }).getByRole('button', { name: 'Supprimer' }).click();
  await page.getByRole('dialog', { name: 'Supprimer l’événement ?' }).getByRole('button', { name: 'Supprimer' }).click();
  await expect(page.getByText('Événement supprimé')).toBeVisible();
  await expect(inCalendar).toHaveCount(0);
});
