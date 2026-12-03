'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deleteAccount } from '@/lib/api/users.api';
import { UnauthorizedError } from '@/lib/errors';

const label = 'mb-1.5 block text-[13px] font-semibold text-ink';
const field =
  'w-full rounded-[10px] border border-line bg-surface px-3.5 py-3 text-sm text-black focus:outline-none focus:ring-2 focus:ring-brand sm:text-[14.5px]';

export function DeleteAccountCard() {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setError(null);
    if (!deletePassword) {
      setError(
        'Veuillez saisir votre mot de passe actuel pour supprimer votre compte.',
      );
      return;
    }
    try {
      await deleteAccount(deletePassword);
      router.push('/login');
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-[18px] border border-danger-line bg-white p-5 sm:gap-4 sm:rounded-[20px] sm:p-7">
      <div>
        <h2 className="font-display font-extrabold text-[14.5px] text-danger sm:text-[15.5px]">
          Supprimer mon compte
        </h2>
        <p className="mt-1 text-[12.5px] text-ink-faint sm:text-[13px]">
          Cette action est définitive et supprime toutes vos données.
        </p>
      </div>
      {!confirmDelete ? (
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="w-full rounded-xl border border-danger bg-white px-[18px] py-[11px] text-[13.5px] font-bold text-danger sm:w-fit"
        >
          Supprimer le compte
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          <div>
            <label htmlFor="deletePassword" className={label}>
              Confirmez avec votre mot de passe actuel
            </label>
            <input
              id="deletePassword"
              type="password"
              className={field}
              required
              autoComplete="current-password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-[13px] text-danger">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={handleDelete}
              disabled={!deletePassword}
              className="rounded-xl bg-danger px-[18px] py-[11px] text-[13.5px] font-bold text-white disabled:opacity-50"
            >
              Oui, supprimer définitivement
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmDelete(false);
                setDeletePassword('');
                setError(null);
              }}
              className="rounded-xl border border-line px-[18px] py-[11px] text-[13.5px] font-bold text-ink-strong"
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

