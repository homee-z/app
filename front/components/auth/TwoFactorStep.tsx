'use client';

import { FormEvent } from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface TwoFactorStepProps {
  code: string;
  onCodeChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  onBack: () => void;
  error: string | null;
  loading: boolean;
}

export function TwoFactorStep({
  code,
  onCodeChange,
  onSubmit,
  onBack,
  error,
  loading,
}: TwoFactorStepProps) {
  return (
    <>
      <div className="flex flex-col gap-2 mb-7">
        <h1 className="font-extrabold text-[28px] sm:text-[32px] leading-tight text-[#20241b]">
          Double authentification
        </h1>
        <p className="text-[15px] text-[#6b6459]">
          Saisissez le code à 6 chiffres généré par votre application d&apos;authentification.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Input
          id="twoFactorCode"
          label="Code de vérification (6 chiffres)"
          type="text"
          required
          autoFocus
          autoComplete="one-time-code"
          placeholder="123456"
          maxLength={6}
          value={code}
          onChange={(e) =>
            onCodeChange(e.target.value.replace(/\D/g, '').slice(0, 6))
          }
          className="text-center text-2xl tracking-[0.3em] font-mono"
        />

        <Button
          type="submit"
          loading={loading}
          disabled={code.length !== 6}
        >
          Confirmer
        </Button>
      </form>

      <div className="mt-6 flex flex-col items-center">
        <button
          type="button"
          onClick={onBack}
          className="text-[14px] font-semibold text-[#a9501f] hover:underline cursor-pointer"
        >
          ← Retour à la connexion
        </button>
      </div>
    </>
  );
}

