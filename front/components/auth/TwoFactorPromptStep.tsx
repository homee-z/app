'use client';

import { FormEvent } from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { GenerateTwoFactorResponse } from '@/lib/api/auth.api';

interface TwoFactorPromptStepProps {
  qrData: GenerateTwoFactorResponse;
  twoFactorCode: string;
  onCodeChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  onSkip: () => void;
  onCopySecret: () => void;
  copied: boolean;
  error: string | null;
  loading: boolean;
}

export function TwoFactorPromptStep({
  qrData,
  twoFactorCode,
  onCodeChange,
  onSubmit,
  onSkip,
  onCopySecret,
  copied,
  error,
  loading,
}: TwoFactorPromptStepProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#f8e9e1] text-[#a9501f] w-fit mb-1">
          Étape recommandée
        </div>
        <h1 className="font-extrabold text-[26px] sm:text-[30px] leading-tight text-[#20241b]">
          Sécurisez votre compte
        </h1>
        <p className="text-[14.5px] text-[#6b6459] leading-relaxed">
          Activez la double authentification (2FA) avec Google Authenticator ou Authy pour protéger les données de votre foyer.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
        >
          {error}
        </div>
      )}

      <div className="p-4 rounded-xl bg-[#faf9f6] border border-[#e6e2da] flex flex-col sm:flex-row items-center gap-5">
        <div className="bg-white p-2.5 rounded-xl border border-[#e6e2da] shadow-xs shrink-0">
          <Image
            src={qrData.qrCodeUrl}
            alt="QR Code 2FA"
            width={160}
            height={160}
            unoptimized
            className="size-40"
          />
        </div>

        <div className="flex flex-col gap-2 text-center sm:text-left">
          <span className="text-xs font-semibold text-[#8a8577] uppercase tracking-wider">
            1. Scannez le code ou copiez la clé :
          </span>
          <code className="p-2 rounded-lg bg-white border border-[#e6e2da] text-xs font-mono tracking-wider break-all text-[#20241b]">
            {qrData.secret}
          </code>
          <button
            type="button"
            onClick={onCopySecret}
            className="text-xs font-bold text-[#c1622a] hover:underline self-center sm:self-start cursor-pointer"
          >
            {copied ? 'Clé copiée !' : 'Copier la clé manuelle'}
          </button>
        </div>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <span className="text-xs font-semibold text-[#8a8577] uppercase tracking-wider">
          2. Saisissez le code à 6 chiffres généré :
        </span>

        <Input
          id="twoFactorCode"
          type="text"
          required
          autoFocus
          placeholder="123456"
          maxLength={6}
          value={twoFactorCode}
          onChange={(e) =>
            onCodeChange(e.target.value.replace(/\D/g, '').slice(0, 6))
          }
          className="text-center font-mono tracking-[0.3em] text-xl"
        />

        <div className="flex flex-col gap-2.5 mt-2">
          <Button
            type="submit"
            loading={loading}
            disabled={twoFactorCode.length !== 6}
          >
            Activer et terminer
          </Button>

          <button
            type="button"
            onClick={onSkip}
            className="w-full py-2.5 text-[14px] font-semibold text-[#6b6459] hover:text-[#20241b] transition-colors cursor-pointer text-center"
          >
            Configurer plus tard →
          </button>
        </div>
      </form>
    </div>
  );
}

