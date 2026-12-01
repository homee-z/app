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
      <h1 className="font-extrabold text-[26px] sm:text-[28px] text-[#20241b] leading-tight">
        Confirmez votre adresse email
      </h1>
      <p className="text-[15px] text-[#6b6459] leading-relaxed">
        Nous avons envoyé un lien de confirmation à{' '}
        <strong className="text-[#20241b]">{email}</strong>. Cliquez dessus pour activer votre compte.
      </p>
      {resendStatus && (
        <p className="text-xs font-medium text-[#c1622a]">{resendStatus}</p>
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
        className="text-[14px] font-bold text-[#a9501f] hover:underline"
      >
        Aller à la connexion
      </Link>
    </div>
  );
}

