'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { authApi } from '@/lib/api/auth.api';
import { ApiError } from '@/lib/errors';

function EmailVerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    token ? 'loading' : 'error',
  );
  const [errorMessage, setErrorMessage] = useState<string>(
    token ? '' : 'Aucun token de confirmation fourni.',
  );

  useEffect(() => {
    if (!token) return;

    let isMounted = true;
    authApi
      .verifyEmail(token)
      .then(() => {
        if (isMounted) {
          setStatus('success');
          setTimeout(() => {
            router.push('/dashboard');
          }, 1500);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setStatus('error');
          if (err instanceof ApiError || err instanceof Error) {
            setErrorMessage(err.message);
          } else {
            setErrorMessage('Lien de confirmation invalide ou expiré');
          }
        }
      });

    return () => {
      isMounted = false;
    };
  }, [token, router]);

  return (
    <AuthLayout>
      <div className="flex flex-col items-center text-center gap-4">
        <h1 className="font-extrabold text-[26px] sm:text-[28px] text-[#20241b] leading-tight">
          {status === 'loading' && 'Confirmation en cours...'}
          {status === 'success' && 'Adresse email confirmée !'}
          {status === 'error' && 'Lien invalide ou expiré'}
        </h1>

        <p className="text-[15px] text-[#6b6459] leading-relaxed">
          {status === 'loading' &&
            'Nous activons votre compte Homee-z, veuillez patienter.'}
          {status === 'success' &&
            'Votre compte est activé. Redirection vers votre espace...'}
          {status === 'error' && errorMessage}
        </p>

        {status === 'error' && (
          <Link
            href="/login"
            className="w-full bg-[#c1622a] hover:bg-[#a9501f] text-white font-bold text-[15px] py-3.5 px-6 rounded-xl transition-all shadow-sm text-center"
          >
            Retour à la connexion
          </Link>
        )}
      </div>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] text-[#8a8577]">
          Chargement...
        </div>
      }
    >
      <EmailVerifyContent />
    </Suspense>
  );
}

