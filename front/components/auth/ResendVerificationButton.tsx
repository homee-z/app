'use client';

import { useState } from 'react';
import { authApi } from '@/lib/api/auth.api';
import { getAuthErrorMessage } from '@/lib/errors';

interface ResendVerificationButtonProps {
  email: string;
}

export function ResendVerificationButton({ email }: ResendVerificationButtonProps) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleClick = async () => {
    if (!email) return;
    setLoading(true);
    setStatus(null);
    try {
      const res = await authApi.resendVerification(email);
      setStatus(res.message || 'Email de confirmation renvoyé !');
    } catch (err: unknown) {
      setStatus(getAuthErrorMessage(err, 'Erreur lors du renvoi'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="self-start font-semibold underline enabled:hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Envoi en cours...' : "Renvoyer l'email de confirmation"}
      </button>
      {status && <p className="text-xs text-ink-soft">{status}</p>}
    </div>
  );
}

