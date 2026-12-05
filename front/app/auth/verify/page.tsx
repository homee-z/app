'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { authApi } from '@/lib/api/auth.api';
import { ApiError } from '@/lib/errors';

function MagicLinkVerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    token ? 'loading' : 'error',
  );
  const [errorMessage, setErrorMessage] = useState<string>(
    token ? '' : 'Aucun token de validation fourni.',
  );

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;
    const verifyToken = async () => {
      try {
        await authApi.verifyMagicLink(token);

        if (isMounted) {
          setStatus('success');
          setTimeout(() => {
            router.push('/dashboard');
          }, 1500);
        }
      } catch (err: unknown) {
        if (isMounted) {
          setStatus('error');
          if (err instanceof ApiError || err instanceof Error) {
            setErrorMessage(err.message);
          } else {
            setErrorMessage('Erreur lors de la validation du lien');
          }
        }
      }
    };

    verifyToken();

    return () => {
      isMounted = false;
    };
  }, [token, router]);

  return (
    <AuthLayout>
      <div className="flex flex-col items-center text-center gap-4">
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
            {status === 'loading' && 'Vérification de votre lien…'}
            {status === 'success' && 'Connexion réussie !'}
            {status === 'error' && 'Lien invalide ou expiré'}
          </h1>

          <p className="text-[15px] text-ink-soft leading-[23px]">
            {status === 'loading' && 'Vous allez être redirigé vers votre foyer dans un instant.'}
            {status === 'success' && 'Vous allez être redirigé vers votre tableau de bord dans un instant.'}
            {status === 'error' && errorMessage}
          </p>
        </div>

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
