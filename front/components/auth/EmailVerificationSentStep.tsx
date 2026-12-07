'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';

interface EmailVerificationSentStepProps {
  email: string;
  resendStatus: string | null;
  resendLoading: boolean;
  onResend: () => void;
}

export function EmailVerificationSentStep({
  email,
  resendStatus,
  resendLoading,
  onResend,
}: EmailVerificationSentStepProps) {
  return (
    <div className="flex flex-col items-center text-center gap-4">
      <div className="relative size-[104px] flex items-center justify-center mb-1">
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
      <h1 className="font-display font-extrabold text-[24px] sm:text-[28px] text-ink leading-tight">
        Confirmez votre adresse email
      </h1>
      <p className="text-[15px] text-ink-soft leading-relaxed">
        Si cette adresse n&apos;est pas encore utilisée, un lien de confirmation a été envoyé à{' '}
        <strong className="text-ink">{email}</strong>. Sinon, essayez de vous connecter.
      </p>
      {resendStatus && (
        <p className="text-xs font-medium text-brand">{resendStatus}</p>
      )}
      <Button
        type="button"
        variant="secondary"
        loading={resendLoading}
        onClick={onResend}
      >
        Renvoyer l&apos;email de confirmation
      </Button>
      <Link
        href="/login"
        className="text-[14px] font-bold text-brand-dark hover:underline"
      >
        Aller à la connexion
      </Link>
    </div>
  );
}

