'use client';

import { Suspense, useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { TwoFactorStep } from '@/components/auth/TwoFactorStep';
import {
  MagicLinkRequestStep,
  MagicLinkSentStep,
} from '@/components/auth/MagicLinkSteps';
import { authApi } from '@/lib/api/auth.api';
import { ApiError } from '@/lib/errors';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isGoogleTwoFactor = searchParams.get('twoFactor') === '1';

  const [mode, setMode] = useState<
    'login' | 'magic-request' | 'magic-sent' | 'two-factor'
  >(isGoogleTwoFactor ? 'two-factor' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get('error') === 'oauth_failed'
      ? 'La connexion avec Google a échoué. Veuillez réessayer.'
      : null,
  );
  const [loading, setLoading] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await authApi.login({ email, password });
      if (res.requiresTwoFactor && res.tempToken) {
        setTempToken(res.tempToken);
        setMode('two-factor');
        return;
      }
      router.push('/dashboard');
    } catch (err: unknown) {
      if (err instanceof ApiError || err instanceof Error) {
        setError(err.message);
      } else {
        setError('Une erreur est survenue lors de la connexion');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTwoFactorSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await authApi.authenticateTwoFactor(tempToken, twoFactorCode);
      router.push('/dashboard');
    } catch (err: unknown) {
      if (err instanceof ApiError || err instanceof Error) {
        setError(err.message);
      } else {
        setError('Code de vérification invalide ou expiré');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMagicLinkSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!email) {
        throw new Error('Veuillez renseigner votre adresse email.');
      }
      await authApi.requestMagicLink(email);
      setMode('magic-sent');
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

  const handleResendMagicLink = async () => {
    setResendLoading(true);
    setResendStatus(null);
    try {
      await authApi.requestMagicLink(email);
      setResendStatus('Lien renvoyé avec succès !');
    } catch (err: unknown) {
      setResendStatus(
        err instanceof Error ? err.message : 'Erreur lors du renvoi',
      );
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <AuthLayout>
      {mode === 'login' && (
        <>
          <div className="flex flex-col gap-2 mb-7">
            <h1 className="font-extrabold text-[28px] sm:text-[32px] leading-tight text-[#20241b]">
              Content de vous revoir
            </h1>
            <p className="text-[15px] text-[#6b6459]">
              Connectez-vous pour retrouver votre foyer.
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

            <Input
              id="password"
              label="Mot de passe"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              rightLabelAction={
                <Link
                  href="/forgot-password"
                  className="font-bold text-[#a9501f] hover:text-[#c1622a] transition-colors"
                >
                  Mot de passe oublié ?
                </Link>
              }
            />

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="size-5 rounded-md border-[1.5px] border-[#e6e2da] text-[#c1622a] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#c1622a]"
              />
              <span className="text-[14px] text-[#25291f]">Se souvenir de moi</span>
            </label>

            <Button type="submit" loading={loading}>
              Se connecter
            </Button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-[#e6e2da]" />
            <span className="text-[13px] text-[#6b6459] font-normal">ou</span>
            <div className="flex-1 h-px bg-[#e6e2da]" />
          </div>

          <div className="flex flex-col gap-2.5">
            <GoogleButton />

            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setError(null);
                setMode('magic-request');
              }}
            >
              <svg className="size-4 text-[#c1622a]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span>Recevoir un lien de connexion par email</span>
            </Button>
          </div>

          <p className="mt-8 text-center text-[14.5px] text-[#6b6459]">
            Pas encore de compte ?{' '}
            <Link href="/register" className="font-bold text-[#a9501f] hover:underline">
              Créer un compte
            </Link>
          </p>
        </>
      )}

      {mode === 'two-factor' && (
        <TwoFactorStep
          code={twoFactorCode}
          onCodeChange={setTwoFactorCode}
          onSubmit={handleTwoFactorSubmit}
          onBack={() => {
            setError(null);
            setTwoFactorCode('');
            setMode('login');
          }}
          error={error}
          loading={loading}
        />
      )}

      {mode === 'magic-request' && (
        <MagicLinkRequestStep
          email={email}
          onEmailChange={setEmail}
          onSubmit={handleMagicLinkSubmit}
          onBack={() => {
            setError(null);
            setMode('login');
          }}
          error={error}
          loading={loading}
        />
      )}

      {mode === 'magic-sent' && (
        <MagicLinkSentStep
          email={email}
          resendStatus={resendStatus}
          resendLoading={resendLoading}
          onResend={handleResendMagicLink}
          onBack={() => {
            setError(null);
            setResendStatus(null);
            setMode('login');
          }}
        />
      )}
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] text-[#8a8577]">
          Chargement...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
