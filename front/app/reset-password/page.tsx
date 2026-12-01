'use client';

import { Suspense, useState, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { PasswordCriteria, isPasswordValid } from '@/components/auth/PasswordCriteria';
import { authApi } from '@/lib/api/auth.api';
import { ApiError } from '@/lib/errors';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    token ? null : 'Lien de réinitialisation invalide ou manquant.'
  );
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!token) {
      setError('Token de réinitialisation manquant.');
      return;
    }

    if (!isPasswordValid(password)) {
      setError('Veuillez renseigner un mot de passe respectant toutes les exigences de sécurité.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);

    try {
      await authApi.resetPassword(token, password);

      setSuccess('Votre mot de passe a été modifié avec succès ! Redirection vers la page de connexion...');
      setTimeout(() => {
        router.push('/login');
      }, 2000);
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

  return (
    <AuthLayout>
      <div className="flex flex-col gap-2 mb-6">
        <h1 className="font-extrabold text-[26px] sm:text-[30px] leading-tight text-[#20241b]">
          Choisissez un nouveau mot de passe
        </h1>
        <p className="text-[14.5px] text-[#6b6459]">
          Définissez un mot de passe robuste et différent de votre mot de passe actuel.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="mb-5 p-3.5 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="password"
          label="Nouveau mot de passe"
          type="password"
          required
          autoComplete="new-password"
          placeholder="••••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <PasswordCriteria value={password} />

        <Input
          id="confirmPassword"
          label="Confirmer le mot de passe"
          type="password"
          required
          autoComplete="new-password"
          placeholder="••••••••••••"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <Button
          type="submit"
          loading={loading}
          disabled={!token || !isPasswordValid(password)}
          className="mt-2"
        >
          Réinitialiser le mot de passe
        </Button>
      </form>

      <div className="mt-6 flex justify-center">
        <Link
          href="/login"
          className="text-[13.5px] font-bold text-[#c1622a] hover:underline"
        >
          ← Retour à la connexion
        </Link>
      </div>
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] text-[#8a8577]">
          Chargement...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
