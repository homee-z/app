'use client';

import { Suspense, useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { ResendVerificationButton } from '@/components/auth/ResendVerificationButton';
import { TwoFactorStep } from '@/components/auth/TwoFactorStep';
import {
  MagicLinkRequestStep,
  MagicLinkSentStep,
} from '@/components/auth/MagicLinkSteps';
import { authApi } from '@/lib/api/auth.api';
import { ApiError, getAuthErrorMessage } from '@/lib/errors';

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
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [magicCode, setMagicCode] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsEmailVerification(false);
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
      setError(
        getAuthErrorMessage(err, 'Une erreur est survenue lors de la connexion'),
      );
      if (
        err instanceof ApiError &&
        err.status === 403 &&
        err.message.toLowerCase().includes('confirmer votre adresse email')
      ) {
        setNeedsEmailVerification(true);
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
      setError(
        getAuthErrorMessage(err, 'Code de vérification invalide ou expiré'),
      );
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
      setMagicCode('');
      setMode('magic-sent');
    } catch (err: unknown) {
      setError(getAuthErrorMessage(err, 'Une erreur est survenue'));
    } finally {
      setLoading(false);
    }
  };

  const handleResendMagicLink = async () => {
    setResendLoading(true);
    setResendStatus(null);
    try {
      await authApi.requestMagicLink(email);
      setMagicCode('');
      setError(null);
      setResendStatus('Lien et code renvoyés avec succès !');
    } catch (err: unknown) {
      setResendStatus(getAuthErrorMessage(err, 'Erreur lors du renvoi'));
    } finally {
      setResendLoading(false);
    }
  };

  const handleMagicCodeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await authApi.verifyMagicLinkCode(email, magicCode);
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(getAuthErrorMessage(err, 'Code de connexion invalide ou expiré'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      {mode === 'login' && (
        <>
          <div className="flex flex-col gap-1.5 lg:gap-2 mb-5 lg:mb-6">
            <h1 className="font-display font-extrabold text-[26px] lg:text-[32px] leading-[1.2] text-ink">
              Content de vous revoir
            </h1>
            <p className="text-[14.5px] lg:text-[15px] leading-[23px] text-ink-soft">
              Connectez-vous pour retrouver votre foyer.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-5 p-3.5 rounded-xl bg-danger-soft border border-danger-line text-danger text-sm flex flex-col gap-2">
              <p>{error}</p>
              {needsEmailVerification && email && (
                <ResendVerificationButton email={email} />
              )}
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

            <div className="flex flex-col gap-1.5">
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
                    className="hidden sm:inline font-bold text-brand-dark hover:text-brand transition-colors"
                  >
                    Mot de passe oublié ?
                  </Link>
                }
              />
              <Link
                href="/forgot-password"
                className="sm:hidden w-fit text-[13.5px] font-bold text-brand-dark hover:underline"
              >
                Mot de passe oublié ?
              </Link>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="size-5 rounded-[6px] border-[1.5px] border-ink-faint text-brand focus:ring-0 focus:ring-offset-0 cursor-pointer accent-brand"
              />
              <span className="text-[14px] text-ink-strong">Se souvenir de moi</span>
            </label>

            <Button type="submit" loading={loading}>
              Se connecter
            </Button>
          </form>

          <div className="flex items-center gap-3 my-5 lg:my-6">
            <div className="flex-1 h-px bg-line" />
            <span className="text-[13px] text-ink-soft font-normal">ou</span>
            <div className="flex-1 h-px bg-line" />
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
              <span className="hidden sm:inline">Recevoir un lien de connexion par email</span>
              <span className="sm:hidden">Recevoir un lien de connexion</span>
            </Button>
          </div>

          <p className="mt-6 text-center text-[14.5px] text-ink-soft">
            Pas encore de compte ?{' '}
            <Link href="/register" className="font-bold text-brand-dark hover:underline">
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
          code={magicCode}
          onCodeChange={setMagicCode}
          onCodeSubmit={handleMagicCodeSubmit}
          error={error}
          loading={loading}
          resendStatus={resendStatus}
          resendLoading={resendLoading}
          onResend={handleResendMagicLink}
          onBack={() => {
            setError(null);
            setResendStatus(null);
            setMagicCode('');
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
        <div className="min-h-screen flex items-center justify-center bg-surface text-ink-faint">
          Chargement...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
