'use client';

import { FormEvent, useState } from 'react';
import { authApi } from '@/lib/api/auth.api';
import { ApiError, frenchError } from '@/lib/errors';
import {
  PasswordCriteria,
  isPasswordValid,
} from '@/components/auth/PasswordCriteria';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const card = 'rounded-[18px] bg-white p-5 sm:rounded-[20px] sm:p-7';
const cardTitle =
  'font-display font-extrabold text-[15px] text-[#20241b] sm:text-base';

interface ChangePasswordCardProps {
  onPasswordChanged?: () => void;
}

export function ChangePasswordCard({
  onPasswordChanged,
}: ChangePasswordCardProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Veuillez saisir votre mot de passe actuel.');
      return;
    }

    if (!isPasswordValid(newPassword)) {
      setError(
        'Le nouveau mot de passe ne respecte pas toutes les exigences de sécurité.',
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }

    if (newPassword === currentPassword) {
      setError(
        'Le nouveau mot de passe doit être différent de votre mot de passe actuel.',
      );
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(
        res.message ||
          'Mot de passe modifié avec succès. Vos autres appareils ont été déconnectés.',
      );
      onPasswordChanged?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : frenchError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className={`${card} space-y-5`}>
      <div className="border-b border-[#ece8e0] pb-3">
        <h2 className={cardTitle}>Modifier le mot de passe</h2>
        <p className="mt-0.5 text-[13px] text-[#8a8577]">
          Confirmez votre identité avec votre mot de passe actuel. Tous vos
          autres appareils seront déconnectés.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#f0d9d9] bg-white p-3 text-sm text-[#b23a3a]"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-[#dce8dc] bg-[#f4faf4] p-3 text-sm text-[#20241b]"
        >
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="currentPasswordForChange"
          label="Mot de passe actuel"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••••••"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />

        <Input
          id="newPasswordForChange"
          label="Nouveau mot de passe"
          type="password"
          required
          autoComplete="new-password"
          placeholder="••••••••••••"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />

        <PasswordCriteria value={newPassword} />

        <Input
          id="confirmNewPasswordForChange"
          label="Confirmer le nouveau mot de passe"
          type="password"
          required
          autoComplete="new-password"
          placeholder="••••••••••••"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <div className="pt-1">
          <Button
            type="submit"
            loading={loading}
            disabled={
              !currentPassword ||
              !isPasswordValid(newPassword) ||
              newPassword !== confirmPassword
            }
            className="sm:w-fit"
          >
            Mettre à jour le mot de passe
          </Button>
        </div>
      </form>
    </section>
  );
}
