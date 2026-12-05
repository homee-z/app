'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api/auth.api';
import { removePushSubscription } from '@/lib/api/users.api';
import { clearOfflineSession } from '@/lib/offline/offline-sync';
import { unsubscribeDeviceFromPush } from '@/lib/pwa/push';

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    const cleanupPush = unsubscribeDeviceFromPush()
      .then((endpoint) => (endpoint ? removePushSubscription(endpoint) : undefined))
      .catch(() => {});

    cleanupPush
      .then(() => authApi.logout())
      .catch(() => {})
      .finally(() => {
        void clearOfflineSession().finally(() => {
          router.push('/login');
        });
      });
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-3">
        <svg
          className="size-8 text-brand animate-spin"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
        <span className="text-sm font-medium text-ink-faint">
          Déconnexion en cours...
        </span>
      </div>
    </div>
  );
}

