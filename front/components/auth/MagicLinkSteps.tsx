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
      <div className="flex flex-col gap-2 mb-7">
        <h1 className="font-extrabold text-[28px] sm:text-[32px] leading-tight text-[#20241b]">
          Connexion sans mot de passe
        </h1>
        <p className="text-[15px] text-[#6b6459]">
          Recevez un lien sécurisé par email pour vous connecter en 1 clic.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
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
          className="text-[14px] font-semibold text-[#a9501f] hover:underline cursor-pointer"
        >
          ← Se connecter avec mot de passe
        </button>
      </div>
    </>
  );
}

interface MagicLinkSentStepProps {
  email: string;
  resendStatus: string | null;
  resendLoading: boolean;
  onResend: () => void;
  onBack: () => void;
}

export function MagicLinkSentStep({
  email,
  resendStatus,
  resendLoading,
  onResend,
  onBack,
}: MagicLinkSentStepProps) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative size-[110px] flex items-center justify-center mb-6">
        <div
          className="absolute inset-0 bg-[#f8e9e1] rounded-tl-[35px] rounded-tr-[85px] rounded-bl-[85px] rounded-br-[32px]"
          aria-hidden="true"
        />
        <div className="relative z-10 size-12 bg-white border-2 border-[#c1622a] rounded-lg flex items-center justify-center shadow-sm">
          <svg className="size-6 text-[#c1622a]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
      </div>

      <h1 className="font-extrabold text-[26px] sm:text-[28px] text-[#20241b] leading-tight mb-2">
        Vérifiez votre boîte mail
      </h1>
      <p className="text-[15px] text-[#6b6459] leading-relaxed mb-5">
        Nous avons envoyé un lien de connexion à<br />
        <strong className="text-[#20241b] font-bold">{email || 'votre adresse email'}</strong>
      </p>

      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#faf9f6] border border-[#e6e2da] text-[13.5px] text-[#8a8577] mb-7">
        <span className="relative flex size-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#c1622a] opacity-75" />
          <span className="relative inline-flex rounded-full size-2.5 bg-[#c1622a]" />
        </span>
        <span>En attente de votre clic sur le lien</span>
      </div>

      <div className="w-full max-w-[320px] flex flex-col gap-3.5 items-center">
        <p className="text-[13.5px] text-[#8a8577]">
          Vous ne trouvez pas l&apos;email ? Vérifiez vos spams.
        </p>

        {resendStatus && (
          <p className="text-xs text-[#c1622a] font-medium">{resendStatus}</p>
        )}

        <Button
          type="button"
          variant="secondary"
          loading={resendLoading}
          onClick={onResend}
        >
          Renvoyer le lien
        </Button>

        <button
          type="button"
          onClick={onBack}
          className="mt-1 text-[13.5px] font-bold text-[#c1622a] hover:underline cursor-pointer"
        >
          ← Utiliser une autre adresse
        </button>
      </div>
    </div>
  );
}

