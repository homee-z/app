'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChangePasswordCard } from './change-password-card';
import { SecurityCard } from './security-card';
import { DeleteAccountCard } from './delete-account-card';

export default function SecuritePage() {
  const [error, setError] = useState<string | null>(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [hasPassword, setHasPassword] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  return (
    <div className="min-h-screen bg-[#faf9f6]">
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 sm:gap-7 sm:px-6 sm:pb-20 sm:pt-12">
        <header>
          <h1 className="font-display font-extrabold text-[21px] text-[#20241b] sm:text-[26px]">
            Paramètres de sécurité
          </h1>
          <nav className="mt-1 flex gap-[18px] sm:gap-5">
            <Link
              href="/parametres/profil"
              className="pb-1.5 text-[13px] font-semibold text-[#8a8577] sm:text-[13.5px]"
            >
              Profil
            </Link>
            <span className="border-b-2 border-[#c1622a] pb-1.5 text-[13px] font-bold text-[#c1622a] sm:text-[13.5px]">
              Sécurité
            </span>
            <Link
              href="/parametres/foyer"
              className="pb-1.5 text-[13px] font-semibold text-[#8a8577] sm:text-[13.5px]"
            >
              Foyer
            </Link>
          </nav>
        </header>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#f0d9d9] bg-white p-3 text-sm text-[#b23a3a]"
          >
            {error}
          </div>
        )}

        <ChangePasswordCard
          twoFactorEnabled={twoFactorEnabled}
          hasPassword={hasPassword}
          onPasswordChanged={() => {
            setHasPassword(true);
            setRefreshTrigger((n) => n + 1);
          }}
        />

        <SecurityCard
          refreshTrigger={refreshTrigger}
          hasPassword={hasPassword}
          onTwoFactorStatusChange={setTwoFactorEnabled}
          onHasPasswordChange={setHasPassword}
        />

        <DeleteAccountCard onError={setError} />
      </main>
    </div>
  );
}
