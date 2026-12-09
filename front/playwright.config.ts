import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Comptes de test et adresse de l'appli : voir e2e/README.md.
// `npm run e2e:prod` lit .env.e2e.prod, sinon on lit .env.e2e (local).
const envFile = process.env.E2E_ENV === 'prod' ? '.env.e2e.prod' : '.env.e2e';
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  testDir: './e2e',
  // Tests en série : ils partagent les mêmes comptes et le même foyer.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Le front en dev compile chaque page au premier passage : on laisse de la marge.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
  ],
});
