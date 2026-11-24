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
      <div className="flex flex-col items-center text-center">
        <div className="relative size-[110px] flex items-center justify-center mb-6">
          <div
            className="absolute inset-0 bg-[#f8e9e1] rounded-tl-[35px] rounded-tr-[85px] rounded-bl-[85px] rounded-br-[32px]"
            aria-hidden="true"
          />
          <div className="relative z-10 size-12 bg-white border-2 border-[#c1622a] rounded-lg flex items-center justify-center shadow-sm">
            {status === 'loading' && (
              <svg className="size-6 text-[#c1622a] animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            )}
            {status === 'success' && (
              <svg className="size-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            )}
            {status === 'error' && (
              <svg className="size-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            )}
          </div>
        </div>

        <h1 className="font-extrabold text-[26px] sm:text-[28px] text-[#20241b] leading-tight mb-2">
          {status === 'loading' && 'Validation en cours...'}
          {status === 'success' && 'Connexion réussie !'}
          {status === 'error' && 'Lien invalide ou expiré'}
        </h1>

        <p className="text-[15px] text-[#6b6459] leading-relaxed mb-6">
          {status === 'loading' && 'Nous authentifions votre session avec le lien magique reçu.'}
          {status === 'success' && 'Vous allez être redirigé vers votre tableau de bord dans un instant...'}
          {status === 'error' && errorMessage}
        </p>

        {status === 'error' && (
          <Link
            href="/login"
            className="w-full bg-[#c1622a] hover:bg-[#a9501f] text-white font-bold text-[15px] py-3.5 px-6 rounded-xl transition-all shadow-sm text-center"
          >
            Retour à la page de connexion
          </Link>
        )}

        {status === 'loading' && (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#faf9f6] border border-[#e6e2da] text-[13.5px] text-[#8a8577]">
            <span>Veuillez patienter...</span>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}

export default function MagicLinkVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] text-[#8a8577]">
          Chargement...
        </div>
      }
    >
      <MagicLinkVerifyContent />
    </Suspense>
  );
}
