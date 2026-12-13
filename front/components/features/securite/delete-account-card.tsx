'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deleteAccount } from '@/lib/api/users.api';
import { getAuthErrorMessage, UnauthorizedError } from '@/lib/errors';
import { clearOfflineSession } from '@/lib/offline/offline-sync';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/modal/Modal';


export function DeleteAccountCard() {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closeModal = () => {
    if (loading) return;
    setConfirmDelete(false);
    setDeletePassword('');
    setError(null);
  };

  const handleDelete = async () => {
    setError(null);
    if (!deletePassword) {
      setError(
        'Veuillez saisir votre mot de passe actuel pour supprimer votre compte.',
      );
      return;
    }
    setLoading(true);
    try {
      await deleteAccount(deletePassword);
      await clearOfflineSession().catch(() => {});
      router.replace('/login');
      router.refresh();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        router.replace('/login');
        router.refresh();
        return;
      }
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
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
      <button
        type="button"
        onClick={() => setConfirmDelete(true)}
        className="w-full rounded-xl border border-danger bg-white px-[18px] py-[11px] text-[13.5px] font-bold text-danger sm:w-fit"
      >
        Supprimer le compte
      </button>

      <Modal
        open={confirmDelete}
        onClose={closeModal}
        title="Supprimer le compte"
      >
        <div className="flex flex-col gap-4">
          <p className="text-[13.5px] text-ink-soft">
            Cette action est définitive et supprime toutes vos données.
          </p>
          <Input
            variant="compact"
            id="deletePassword"
            type="password"
            label="Confirmez avec votre mot de passe actuel"
            required
            autoComplete="current-password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
          />
          {error && (
            <p role="alert" className="text-[13px] text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-2.5">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              disabled={loading}
              onClick={closeModal}
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="danger"
              className="flex-1"
              loading={loading}
              onClick={handleDelete}
              disabled={!deletePassword || loading}
            >
              Supprimer
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}

