'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { EmailVerificationSentStep } from '@/components/auth/EmailVerificationSentStep';
import { TwoFactorPromptStep } from '@/components/auth/TwoFactorPromptStep';
import {
  PasswordCriteria,
  isPasswordValid,
} from '@/components/auth/PasswordCriteria';
import { authApi, GenerateTwoFactorResponse } from '@/lib/api/auth.api';
import { ApiError } from '@/lib/errors';

export default function RegisterPage() {
  const router = useRouter();
  const register = authApi.register;

  const [step, setStep] = useState<'form' | 'email-sent' | '2fa-prompt'>('form');
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [qrData, setQrData] = useState<GenerateTwoFactorResponse | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [activatingLoading, setActivatingLoading] = useState(false);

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
      const res = await register({
        firstName,
        lastName: lastName || firstName,
        email,
        password,
      });

      if (res.requiresEmailVerification) {
        setStep('email-sent');
        return;
      }

      try {
        const qr = await authApi.generateTwoFactor();
        setQrData(qr);
        setStep('2fa-prompt');
      } catch {
        router.push('/dashboard');
      }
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

  const handleEnable2fa = async (e: FormEvent) => {
    e.preventDefault();
    if (!qrData || twoFactorCode.length !== 6) return;

    setError(null);
    setActivatingLoading(true);

    try {
      await authApi.enableTwoFactor(twoFactorCode);
      router.push('/dashboard');
    } catch (err: unknown) {
      if (err instanceof ApiError || err instanceof Error) {
        setError(err.message);
      } else {
        setError('Code à 6 chiffres incorrect ou expiré');
      }
    } finally {
      setActivatingLoading(false);
    }
  };

  const handleSkip2fa = () => {
    router.push('/dashboard');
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

  const copySecret = () => {
    if (qrData?.secret) {
      navigator.clipboard.writeText(qrData.secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AuthLayout
      pitchTitle="Rejoignez votre foyer, ou créez-le."
      pitchSubtitle="Corvées, courses, recettes et chat : tout au même endroit."
    >
      {step === 'form' && (
        <>
          <div className="flex flex-col gap-1.5 lg:gap-2 mb-5">
            <h1 className="font-display font-extrabold text-[26px] lg:text-[32px] leading-[1.2] text-ink">
              Créer un compte
            </h1>
            <p className="text-[14.5px] lg:text-[15px] leading-[23px] text-ink-soft">
              Quelques secondes suffisent.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-danger-soft border border-danger-line text-danger text-sm"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-[18px] lg:gap-5">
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
              helperText={!password ? '12 caractères minimum.' : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <PasswordCriteria value={password} />

            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                required
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 size-5 rounded-[6px] border-[1.5px] border-ink-faint text-brand focus:ring-0 focus:ring-offset-0 cursor-pointer accent-brand"
              />
              <span className="text-[14px] text-ink-strong leading-[21px]">
                J&apos;accepte les{' '}
                <Link
                  href="/cgu"
                  className="font-bold text-brand-dark hover:underline"
                >
                  conditions d&apos;utilisation
                </Link>{' '}
                et la{' '}
                <Link
                  href="/politique-confidentialite"
                  className="font-bold text-brand-dark hover:underline"
                >
                  politique de confidentialité
                </Link>
                .
              </span>
            </label>

            <Button type="submit" loading={loading}>
              Créer mon compte
            </Button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-line" />
            <span className="text-[13px] text-ink-soft font-normal">ou</span>
            <div className="flex-1 h-px bg-line" />
          </div>

          <GoogleButton label="Continuer avec Google" />

          <p className="mt-5 text-center text-[14.5px] text-ink-soft">
            Déjà un compte ?{' '}
            <Link
              href="/login"
              className="font-bold text-brand-dark hover:underline"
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

      {step === '2fa-prompt' && qrData && (
        <TwoFactorPromptStep
          qrData={qrData}
          twoFactorCode={twoFactorCode}
          onCodeChange={setTwoFactorCode}
          onSubmit={handleEnable2fa}
          onSkip={handleSkip2fa}
          onCopySecret={copySecret}
          copied={copied}
          error={error}
          loading={activatingLoading}
        />
      )}
    </AuthLayout>
  );
}
