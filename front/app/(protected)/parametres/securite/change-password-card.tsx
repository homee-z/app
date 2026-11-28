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
  twoFactorEnabled: boolean;
  hasPassword?: boolean;
  onPasswordChanged?: () => void;
}

export function ChangePasswordCard({
  twoFactorEnabled,
  hasPassword = true,
  onPasswordChanged,
}: ChangePasswordCardProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (hasPassword && !currentPassword) {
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

    if (hasPassword && newPassword === currentPassword) {
      setError(
        'Le nouveau mot de passe doit être différent de votre mot de passe actuel.',
      );
      return;
    }

    if (twoFactorEnabled && twoFactorCode.length !== 6) {
      setError(
        'Veuillez saisir le code à 6 chiffres de votre application 2FA.',
      );
      return;
    }

    setLoading(true);
    try {
      const res = hasPassword
        ? await authApi.changePassword({
            currentPassword,
            newPassword,
            ...(twoFactorEnabled ? { twoFactorCode } : {}),
          })
        : await authApi.setPassword({
            newPassword,
            ...(twoFactorEnabled ? { twoFactorCode } : {}),
          });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTwoFactorCode('');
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
        <h2 className={cardTitle}>
          {hasPassword ? 'Modifier le mot de passe' : 'Définir un mot de passe'}
        </h2>
        <p className="mt-0.5 text-[13px] text-[#8a8577]">
          {hasPassword
            ? `Confirmez votre identité avec votre mot de passe actuel${twoFactorEnabled ? ' et votre code 2FA' : ''}. Tous vos autres appareils seront déconnectés.`
            : 'Votre compte a été créé via Google. Définissez un mot de passe pour pouvoir aussi vous connecter par e-mail ou dissocier Google.'}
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
        {hasPassword && (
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
        )}

        <Input
          id="newPasswordForChange"
          label={hasPassword ? 'Nouveau mot de passe' : 'Mot de passe'}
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

        {twoFactorEnabled && (
          <Input
            id="twoFactorCodeForPasswordChange"
            label="Code de vérification 2FA (6 chiffres)"
            type="text"
            required
            autoComplete="one-time-code"
            placeholder="123456"
            maxLength={6}
            value={twoFactorCode}
            onChange={(e) =>
              setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))
            }
            className="max-w-xs text-center font-mono tracking-[0.3em] text-lg"
          />
        )}

        <div className="pt-1">
          <Button
            type="submit"
            loading={loading}
            disabled={
              (hasPassword && !currentPassword) ||
              !isPasswordValid(newPassword) ||
              newPassword !== confirmPassword ||
              (twoFactorEnabled && twoFactorCode.length !== 6)
            }
            className="sm:w-fit"
          >
            {hasPassword
              ? 'Mettre à jour le mot de passe'
              : 'Définir le mot de passe'}
          </Button>
        </div>
      </form>
    </section>
  );
}

