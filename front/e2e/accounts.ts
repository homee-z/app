import { existsSync } from 'node:fs';
import { test } from '@playwright/test';

// Comptes utilisés par les tests. Les valeurs viennent de .env.e2e (jamais commité).
export const ACCOUNTS = {
  admin: { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD },
  guest: { email: process.env.E2E_GUEST_EMAIL, password: process.env.E2E_GUEST_PASSWORD },
} as const;

export type AccountName = keyof typeof ACCOUNTS;

// Fichier où la session du compte est enregistrée après la connexion.
export const sessionFile = (name: AccountName) => `e2e/.auth/${process.env.E2E_ENV ?? 'local'}-${name}.json`;

// À appeler en haut d'un fichier de test : les tests du fichier tournent connectés avec ce compte,
// et sont ignorés si le compte n'est pas renseigné.
export function loginAs(name: AccountName) {
  const file = sessionFile(name);
  test.use({ storageState: existsSync(file) ? file : undefined });
  test.beforeEach(() => {
    test.skip(!ACCOUNTS[name].email, `Compte ${name} non renseigné dans .env.e2e`);
  });
}
