'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { authApi } from '@/lib/api/auth.api';
import { ApiError } from '@/lib/errors';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await authApi.forgotPassword(email);
      setIsSent(true);
    } catch (err: unknown) {
      if (err instanceof ApiError || err instanceof Error) {
        setError(err.message);
      } else {
        setError('Une erreur est survenue');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      {!isSent ? (
        <>
          <div className="flex flex-col gap-2 mb-6">
            <h1 className="font-extrabold text-[28px] sm:text-[30px] leading-tight text-[#20241b]">
              Mot de passe oublié ?
            </h1>
            <p className="text-[15px] text-[#6b6459] leading-relaxed">
              Indiquez votre adresse email, nous vous envoyons un lien pour le réinitialiser.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <Input
              id="email"
              label="Adresse email"
              type="email"
              required
              autoComplete="email"
              placeholder="vous@exemple.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Button type="submit" loading={loading}>
              Envoyer le lien
            </Button>
          </form>

          <div className="mt-6 flex justify-center">
            <Link
              href="/login"
              className="text-[13.5px] font-bold text-[#c1622a] hover:underline"
            >
              ← Retour à la connexion
            </Link>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center text-center">
          <div className="relative size-[100px] flex items-center justify-center mb-6">
            <div
              className="absolute inset-0 bg-[#f8e9e1] rounded-tl-[30px] rounded-tr-[70px] rounded-bl-[70px] rounded-br-[28px]"
              aria-hidden="true"
            />
            <div className="relative z-10 size-11 bg-white border-2 border-[#c1622a] rounded-lg flex items-center justify-center shadow-sm">
              <svg className="size-5 text-[#c1622a]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
          </div>

          <h2 className="font-extrabold text-[26px] text-[#20241b] leading-tight mb-2">
            Vérifiez votre boîte mail
          </h2>
          <p className="text-[15px] text-[#6b6459] leading-relaxed mb-6">
            Si un compte est associé à <strong className="text-[#20241b]">{email}</strong>, un lien sécurisé de réinitialisation vous a été envoyé.
          </p>

          <div className="w-full flex flex-col gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsSent(false)}
            >
              Renvoyer un autre lien
            </Button>

            <Link
              href="/login"
              className="mt-2 text-[13.5px] font-bold text-[#c1622a] hover:underline"
            >
              ← Retour à la connexion
            </Link>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
