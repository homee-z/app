'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { authApi } from '@/lib/api/auth.api';
import { ApiError } from '@/lib/errors';

function MagicLinkVerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<'ready' | 'loading' | 'success' | 'error'>(
    token ? 'ready' : 'error',
  );
  const [errorMessage, setErrorMessage] = useState<string>(
    token ? '' : 'Aucun token de validation fourni.',
  );

  const handleConfirm = async () => {
    if (!token || status === 'loading') return;
    setStatus('loading');
    setErrorMessage('');

    try {
      const res = (await authApi.verifyMagicLink(token)) as {
        requiresTwoFactor?: boolean;
      };
      setStatus('success');
      setTimeout(() => {
        router.push(res?.requiresTwoFactor ? '/login?twoFactor=1' : '/dashboard');
      }, 1200);
    } catch (err: unknown) {
      setStatus('error');
      if (err instanceof ApiError || err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Erreur lors de la validation du lien');
      }
    }
  };

  return (
    <AuthLayout>
      <div className="flex flex-col items-center text-center gap-4">
        {status === 'ready' && (
          <div className="size-14 rounded-full bg-brand-pale border border-brand/30 flex items-center justify-center mb-1">
            <svg className="size-6 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
        )}
        {status === 'loading' && (
          <div
            className="size-14 rounded-full border-[3px] border-line border-t-brand animate-spin mb-1"
            aria-label="Vérification en cours"
          />
        )}
        {status === 'success' && (
          <div className="size-14 rounded-full bg-success-soft border border-success-line flex items-center justify-center mb-1">
            <svg className="size-6 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
        {status === 'error' && (
          <div className="size-14 rounded-full bg-danger-soft border border-danger-line flex items-center justify-center mb-1">
            <svg className="size-6 text-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <h1 className="font-display font-extrabold text-[24px] sm:text-[28px] text-ink leading-tight">
            {status === 'ready' && 'Confirmer votre connexion'}
            {status === 'loading' && 'Vérification de votre lien…'}
            {status === 'success' && 'Connexion réussie !'}
            {status === 'error' && 'Lien invalide ou expiré'}
          </h1>

          <p className="text-[15px] text-ink-soft leading-[23px]">
            {status === 'ready' &&
              "Cliquez sur le bouton ci-dessous pour vous connecter à votre compte Homee'z."}
            {status === 'loading' && 'Vous allez être redirigé vers votre foyer dans un instant.'}
            {status === 'success' && 'Vous allez être redirigé vers votre tableau de bord dans un instant.'}
            {status === 'error' && errorMessage}
          </p>
        </div>

        {status === 'ready' && (
          <button
            type="button"
            onClick={handleConfirm}
            className="mt-2 w-full cursor-pointer bg-brand hover:bg-brand-dark text-white font-bold text-[15px] py-[13px] px-6 rounded-xl transition-all text-center"
          >
            Se connecter maintenant
          </button>
        )}

        {status === 'error' && (
          <Link
            href="/login"
            className="mt-2 w-full bg-brand hover:bg-brand-dark text-white font-bold text-[15px] py-[13px] px-6 rounded-xl transition-all text-center"
          >
            Retour à la page de connexion
          </Link>
        )}
      </div>
    </AuthLayout>
  );
}

export default function MagicLinkVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-surface text-ink-faint">
          Chargement...
        </div>
      }
    >
      <MagicLinkVerifyContent />
    </Suspense>
  );
}
