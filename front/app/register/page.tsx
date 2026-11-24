'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { EmailVerificationSentStep } from '@/components/auth/EmailVerificationSentStep';
import {
  PasswordCriteria,
  isPasswordValid,
} from '@/components/auth/PasswordCriteria';
import { authApi } from '@/lib/api/auth.api';
import { ApiError } from '@/lib/errors';

export default function RegisterPage() {
  const router = useRouter();

  const [step, setStep] = useState<'form' | 'email-sent'>('form');
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!acceptTerms) {
      setError("Veuillez accepter les conditions d'utilisation pour continuer.");
      return;
    }

    if (!isPasswordValid(password)) {
      setError(
        'Veuillez renseigner un mot de passe respectant toutes les exigences de sécurité.',
      );
      return;
    }

    setLoading(true);

    try {
      const res = await authApi.register({
        firstName,
        lastName: lastName || firstName,
        email,
        password,
      });

      if (res.requiresEmailVerification) {
        setStep('email-sent');
        return;
      }

      router.push('/dashboard');
    } catch (err: unknown) {
      if (err instanceof ApiError || err instanceof Error) {
        setError(err.message);
      } else {
        setError("Une erreur est survenue lors de l'inscription");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setResendLoading(true);
    setResendStatus(null);
    try {
      await authApi.resendVerification(email);
      setResendStatus('Email de confirmation renvoyé !');
    } catch (err: unknown) {
      setResendStatus(
        err instanceof Error ? err.message : 'Erreur lors du renvoi',
      );
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <AuthLayout
      pitchTitle="Votre foyer mérite mieux qu'un tableau sur le frigo. Créez-le."
      pitchSubtitle="Corvées, courses, recettes et chat : tout au même endroit."
    >
      {step === 'form' && (
        <>
          <div className="flex flex-col gap-2 mb-6">
            <h1 className="font-extrabold text-[28px] sm:text-[32px] leading-tight text-[#20241b]">
              Créer un compte
            </h1>
            <p className="text-[15px] text-[#6b6459]">
              Quelques secondes suffisent.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input
                id="firstName"
                label="Prénom"
                type="text"
                required
                autoComplete="given-name"
                placeholder="Léa"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />

              <Input
                id="lastName"
                label="Nom"
                type="text"
                required
                autoComplete="family-name"
                placeholder="Martin"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>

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

            <Input
              id="password"
              label="Mot de passe"
              type="password"
              required
              autoComplete="new-password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <PasswordCriteria value={password} />

            <label className="flex items-start gap-2.5 cursor-pointer select-none mt-1">
              <input
                type="checkbox"
                required
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 size-5 rounded-md border-[1.5px] border-[#e6e2da] text-[#c1622a] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#c1622a]"
              />
              <span className="text-[13.5px] text-[#25291f] leading-snug">
                J&apos;accepte les{' '}
                <Link
                  href="/mentions-legales"
                  className="font-bold text-[#a9501f] hover:underline"
                >
                  conditions d&apos;utilisation
                </Link>{' '}
                et la{' '}
                <Link
                  href="/mentions-legales"
                  className="font-bold text-[#a9501f] hover:underline"
                >
                  politique de confidentialité
                </Link>
                .
              </span>
            </label>

            <Button type="submit" loading={loading} className="mt-2">
              Créer mon compte
            </Button>
          </form>

          <p className="mt-8 text-center text-[14.5px] text-[#6b6459]">
            Déjà un compte ?{' '}
            <Link
              href="/login"
              className="font-bold text-[#a9501f] hover:underline"
            >
              Se connecter
            </Link>
          </p>
        </>
      )}

      {step === 'email-sent' && (
        <EmailVerificationSentStep
          email={email}
          resendStatus={resendStatus}
          resendLoading={resendLoading}
          onResend={handleResendVerification}
        />
      )}
    </AuthLayout>
  );
}
