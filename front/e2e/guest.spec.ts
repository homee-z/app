import { expect, test } from '@playwright/test';
import { loginAs } from './accounts';

// Vue invité (Lyly). Le compte invité doit avoir le rôle « Invité » dans son foyer par défaut.
loginAs('guest');

for (const path of ['/budget', '/rappels', '/chat']) {
  test(`un invité est renvoyé au tableau de bord depuis ${path} @prod`, async ({ page }) => {
    await page.goto(path);
    await page.waitForURL('**/dashboard');
  });
}

test("un invité ne voit ni Budget, ni Rappels, ni Chat dans la nav @prod", async ({ page }) => {
  await page.goto('/dashboard');
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  await expect(nav.getByRole('link', { name: 'Corvées' })).toBeVisible();
  for (const label of ['Budget', 'Rappels', 'Chat']) {
    await expect(nav.getByRole('link', { name: label })).toHaveCount(0);
  }
});
