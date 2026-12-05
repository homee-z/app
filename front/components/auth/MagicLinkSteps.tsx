'use client';

import { FormEvent } from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface MagicLinkRequestStepProps {
  email: string;
  onEmailChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  onBack: () => void;
  error: string | null;
  loading: boolean;
}

export function MagicLinkRequestStep({
  email,
  onEmailChange,
  onSubmit,
  onBack,
  error,
  loading,
}: MagicLinkRequestStepProps) {
  return (
    <>
      <div className="flex flex-col gap-1.5 lg:gap-2 mb-6">
        <h1 className="font-display font-extrabold text-[26px] lg:text-[32px] leading-[1.2] text-ink">
          Connexion sans mot de passe
        </h1>
        <p className="text-[14.5px] lg:text-[15px] leading-[23px] text-ink-soft">
          Recevez un lien sécurisé par email pour vous connecter en 1 clic.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-5 p-3.5 rounded-xl bg-danger-soft border border-danger-line text-danger text-sm">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Input
          id="magicEmail"
          label="Votre adresse email"
          type="email"
          required
          autoComplete="email"
          placeholder="vous@exemple.com"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
        />

        <Button type="submit" loading={loading}>
          Recevoir mon lien de connexion
        </Button>
      </form>

      <div className="mt-6 flex flex-col items-center">
        <button
          type="button"
          onClick={onBack}
          className="text-[14px] font-semibold text-brand-dark hover:underline cursor-pointer"
        >
          ← Se connecter avec mot de passe
        </button>
      </div>
    </>
  );
}

interface MagicLinkSentStepProps {
  email: string;
  code: string;
  onCodeChange: (value: string) => void;
  onCodeSubmit: (e: FormEvent) => void;
  error: string | null;
  loading: boolean;
  resendStatus: string | null;
  resendLoading: boolean;
  onResend: () => void;
  onBack: () => void;
}

export function MagicLinkSentStep({
  email,
  code,
  onCodeChange,
  onCodeSubmit,
  error,
  loading,
  resendStatus,
  resendLoading,
  onResend,
  onBack,
}: MagicLinkSentStepProps) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative size-[104px] flex items-center justify-center mb-5">
        <div
          className="absolute inset-0 bg-brand-tint rounded-tl-[33px] rounded-tr-[80px] rounded-bl-[81px] rounded-br-[31px]"
          aria-hidden="true"
        />
        <div className="relative z-10 size-11 bg-white border-2 border-brand rounded-md flex items-center justify-center">
          <svg className="size-5 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
      </div>

      <h1 className="font-display font-extrabold text-[24px] sm:text-[28px] text-ink leading-tight mb-2">
        Vérifiez votre boîte mail
      </h1>
      <p className="text-[15px] text-ink-soft leading-[23px] mb-5">
        Nous avons envoyé un lien et un code de connexion à<br />
        <strong className="text-ink font-bold">{email || 'votre adresse email'}</strong>
      </p>

      {error && (
        <div role="alert" className="w-full mb-4 p-3.5 rounded-xl bg-danger-soft border border-danger-line text-danger text-sm text-left">
          {error}
        </div>
      )}

      <form onSubmit={onCodeSubmit} className="w-full flex flex-col gap-3.5 mb-5 text-left">
        <Input
          id="magicCode"
          label="Code reçu par email (6 chiffres)"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          maxLength={6}
          value={code}
          onChange={(e) =>
            onCodeChange(e.target.value.replace(/\D/g, '').slice(0, 6))
          }
          helperText="Pratique si vous ouvrez l'email sur un autre appareil (téléphone)."
          className="text-center text-2xl tracking-[0.3em] font-mono"
        />

        <Button
          type="submit"
          loading={loading}
          disabled={code.length !== 6}
        >
          Me connecter avec ce code
        </Button>
      </form>

      <div className="w-full flex flex-col gap-3 items-center pt-4 border-t border-line">
        <p className="text-[13px] text-ink-faint">
          Vous pouvez aussi cliquer directement sur le bouton dans l&apos;email depuis cet appareil.
        </p>

        {resendStatus && (
          <p className="text-xs text-brand font-medium">{resendStatus}</p>
        )}

        <Button
          type="button"
          variant="secondary"
          loading={resendLoading}
          onClick={onResend}
        >
          Renvoyer le lien et le code
        </Button>

        <button
          type="button"
          onClick={onBack}
          className="mt-1 text-[13.5px] font-bold text-brand hover:underline cursor-pointer"
        >
          ← Utiliser une autre adresse
        </button>
      </div>
    </div>
  );
}

