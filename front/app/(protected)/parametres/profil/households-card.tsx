'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { frenchError } from '@/lib/errors';
import { listMyHouseholds, removeMember, setDefaultHousehold } from '@/lib/api/households.api';
import { type Household } from '@/types/household-types';

const card = 'rounded-[18px] bg-white p-5 sm:rounded-[20px] sm:p-7';
const cardTitle = 'font-display text-[15px] font-extrabold text-ink';
const ROLE_LABEL = { admin: 'Admin', member: 'Membre', guest: 'Invité' } as const;
const smallBtn =
  'rounded-[9px] border bg-white px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-60';

export function HouseholdsCard({ userId }: { userId: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Household[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        setItems(await listMyHouseholds());
      } catch (e) {
        setError(frenchError(e));
        setItems([]);
      }
    })();
  }, [version]);

  async function leave(h: Household) {
    setBusyId(h.id);
    setError(null);
    try {
      await removeMember(h.id, userId);
      setConfirmId(null);
      setVersion((v) => v + 1);
      router.refresh();
    } catch (e) {
      setError(
        frenchError(e, {
          409: 'Vous êtes le dernier administrateur : désignez un autre admin avant de partir.',
        }),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function makeDefault(h: Household) {
    setBusyId(h.id);
    setError(null);
    try {
      await setDefaultHousehold(h.id);
      setVersion((v) => v + 1);
      router.refresh();
    } catch (e) {
      setError(frenchError(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className={`${card} space-y-3.5`}>
      <h2 className={cardTitle}>Vos foyers</h2>

      {error && <p className="text-[13px] text-danger">{error}</p>}

      {items === null && <p className="text-[13px] text-ink-faint">Chargement…</p>}

      {items?.length === 0 && !error && (
        <p className="text-[13px] text-ink-faint">
          Vous n&apos;avez pas encore de foyer.{' '}
          <Link href="/foyer" className="font-bold text-brand underline">
            Créer ou rejoindre un foyer
          </Link>
        </p>
      )}

      {items?.map((h) => {
        const pending = h.status === 'pending';
        return (
          <div key={h.id} className="rounded-xl bg-surface px-3.5 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[13.5px] font-bold text-ink">{h.name}</p>
                  {!pending && h.isDefault && (
                    <span className="shrink-0 rounded-full bg-brand-tint px-2 py-0.5 text-[10.5px] font-bold text-brand">
                      Par défaut
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] text-ink-faint">
                  {pending
                    ? 'En attente de validation'
                    : `${ROLE_LABEL[h.role]} · ${h.memberCount} membre${h.memberCount > 1 ? 's' : ''}`}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap justify-end gap-2">
                {!pending && !h.isDefault && (
                  <button
                    type="button"
                    disabled={busyId === h.id}
                    onClick={() => makeDefault(h)}
                    className={`${smallBtn} border-line text-ink-strong`}
                  >
                    Définir par défaut
                  </button>
                )}
                {pending ? (
                  <button
                    type="button"
                    disabled={busyId === h.id}
                    onClick={() => leave(h)}
                    className={`${smallBtn} border-line text-ink-strong`}
                  >
                    Annuler la demande
                  </button>
                ) : h.role === 'admin' ? (
                  <Link
                    href={`/parametres/foyer?foyer=${h.id}`}
                    className={`${smallBtn} border-line text-ink-strong`}
                  >
                    Gérer
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(h.id)}
                    className={`${smallBtn} border-danger-line text-danger`}
                  >
                    Quitter
                  </button>
                )}
              </div>
            </div>

            {confirmId === h.id && (
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line-soft pt-3">
                <p className="text-[12.5px] text-ink-soft">Quitter « {h.name} » ?</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmId(null)}
                    className={`${smallBtn} border-line text-ink-strong`}
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={busyId === h.id}
                    onClick={() => leave(h)}
                    className={`${smallBtn} border-danger text-danger`}
                  >
                    Confirmer
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {!!items?.length && (
        <Link href="/foyer?ajouter=1" className="inline-block text-[13px] font-bold text-brand underline">
          Créer ou rejoindre un autre foyer
        </Link>
      )}
    </section>
  );
}
