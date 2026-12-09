'use client';

import { useState } from 'react';
import { SettingsTabs } from '@/components/navigation/SettingsTabs';
import { ChangePasswordCard } from '@/components/features/securite/change-password-card';
import { SecurityCard } from '@/components/features/securite/security-card';
import { DeleteAccountCard } from '@/components/features/securite/delete-account-card';

export default function SecuritePage() {
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [hasPassword, setHasPassword] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  return (
    <div>
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 sm:gap-7 sm:px-6 sm:pb-20 sm:pt-12">
        <header>
          <h1 className="font-display font-extrabold text-[21px] text-ink sm:text-[26px]">
            Paramètres de sécurité
          </h1>
          <SettingsTabs active="securite" />
        </header>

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

        <DeleteAccountCard />
      </main>
    </div>
  );
}
