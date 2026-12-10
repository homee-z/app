'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { SettingsTabs } from '@/components/navigation/SettingsTabs';
import { useRouter, useSearchParams } from 'next/navigation';
import { getProfile } from '@/lib/api/users.api';
import {
  approveMember,
  listMembers,
  listMyHouseholds,
  regenerateCode,
  renameHousehold,
  deleteHousehold,
  rejectMember,
  removeMember,
  updateMemberRole,
} from '@/lib/api/households.api';
import { 
  type Household,
  type HouseholdMember,
  type HouseholdRole,
} from '@/types/household-types';
import { frenchError } from '@/lib/errors';
import { InviteShare } from '@/components/households/InviteShare';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/modal/Modal';
import { ConfirmDialog } from '@/components/ui/modal/ConfirmDialog';
import { Skeleton } from '@/components/ui/loading/Skeleton';
import { BrandLoader } from '@/components/ui/loading/BrandLoader';

const AVATAR_COLORS = ['var(--avatar-1)', 'var(--avatar-2)', 'var(--avatar-3)', 'var(--avatar-4)'];
const ROLE_LABEL: Record<HouseholdRole, string> = {
  admin: 'Administrateur',
  member: 'Membre',
  guest: 'Invité',
};

function Avatar({ m, index }: { m: HouseholdMember; index: number }) {
  if (m.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={m.avatarUrl} alt="" className="size-8 shrink-0 rounded-full object-cover lg:size-9" />;
  }
  return (
    <span
      className="flex size-8 shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold text-white lg:size-9 lg:text-[13.5px]"
      style={{ background: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
    >
      {(m.firstName?.[0] ?? '?').toUpperCase()}
    </span>
  );
}

function FoyerSettings() {
  const router = useRouter();
  const params = useSearchParams();
  const wantedId = params.get('foyer');

  const [me, setMe] = useState<string | null>(null);
  const [household, setHousehold] = useState<Household | null>(null);
  const [adminHouseholds, setAdminHouseholds] = useState<Household[]>([]);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [code, setCode] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [profile, all] = await Promise.all([getProfile(), listMyHouseholds()]);
      const admins = all.filter((h) => h.status === 'active' && h.role === 'admin');
      const target = wantedId
        ? admins.find((h) => h.id === wantedId)
        : (admins.find((h) => h.isDefault) ?? admins[0]);
      if (!target) {
        router.replace('/parametres/profil');
        return;
      }
      const list = await listMembers(target.id);
      setMe(profile.id);
      setHousehold(target);
      setAdminHouseholds(admins);
      setCode(target.code ?? '');
      setName(target.name);
      setMembers(list);
      setError(null);
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setLoading(false);
    }
  }, [wantedId, router]);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  async function run(key: string, action: () => Promise<unknown>, overrides?: Partial<Record<number, string>>) {
    setBusy(key);
    setError(null);
    try {
      await action();
      await load();
    } catch (err) {
      setError(frenchError(err, overrides));
    } finally {
      setBusy(null);
      setConfirmRemove(null);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Impossible de copier le code. Copiez-le manuellement.');
    }
  }

  async function regenerate() {
    if (!household) return;
    setBusy('code');
    setError(null);
    try {
      const res = await regenerateCode(household.id);
      setCode(res.code);
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <BrandLoader
        feature="parametres"
        label="Chargement…"
        skeleton={<FoyerSkeleton />}
      />
    );
  }
  if (!household) return <p className="px-5 py-12 text-[14px] text-danger">{error}</p>;

  const active = members.filter((m) => m.status === 'active');
  const pending = members.filter((m) => m.status === 'pending');
  const adminCount = active.filter((m) => m.role === 'admin').length;
  const removing = confirmRemove ? members.find((m) => m.userId === confirmRemove) : undefined;

  return (
    <div>
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[21px] font-extrabold text-ink lg:text-[26px]">
          Paramètres du foyer
        </h1>
        <SettingsTabs active="foyer" />
      </div>

      {adminHouseholds.length > 1 && (
        <Card className="flex flex-col gap-3">
          <CardTitle>Foyer à gérer</CardTitle>
          <Select
              value={household.id}
              aria-label="Foyer à gérer"
              onChange={(e) => {
                setConfirmDelete(false);
                setConfirmRemove(null);
                setInviteOpen(false);
                router.replace(`/parametres/foyer?foyer=${e.target.value}`);
              }}
              className="lg:text-[14.5px]"
            >
              {adminHouseholds.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.isDefault ? `${h.name} (par défaut)` : h.name}
                </option>
              ))}
          </Select>
        </Card>
      )}

      {error && (
        <p role="alert" className="rounded-[12px] border border-danger-line bg-white px-4 py-3 text-[13px] text-danger">
          {error}
        </p>
      )}

      <Card className="flex flex-col gap-3">
        <CardTitle>Nom du foyer</CardTitle>
        <form
          className="flex flex-col gap-3 lg:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            run('name', () => renameHousehold(household.id, name.trim()), {
              400: 'Le nom doit contenir entre 2 et 50 caractères.',
            });
          }}
        >
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
            aria-label="Nom du foyer"
            variant="field" className="flex-1 lg:text-[14.5px]"
          />
          <Button
            type="submit"
            disabled={busy === 'name' || name.trim() === household.name || name.trim().length < 2}
            size="form"
          >
            {busy === 'name' ? '…' : 'Enregistrer'}
          </Button>
        </form>
      </Card>

      <Card id="code" className="flex flex-col gap-3 lg:gap-3.5">
        <CardTitle>Code d&apos;invitation</CardTitle>
        <p className="hidden text-[13.5px] text-ink-faint lg:block">
          Partagez ce code pour inviter un nouveau membre à rejoindre le foyer.
        </p>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <span className="flex-1 rounded-[12px] border border-dashed border-line-strong bg-surface px-4 py-3.5 text-center font-display text-[16px] font-extrabold tracking-[0.06em] text-brand lg:text-left lg:text-[17px]">
            {code || '—'}
          </span>
          <div className="flex gap-2.5">
            <Button variant="outline" size="sm" onClick={copy} disabled={!code} className="flex-1 lg:flex-none">
              {copied ? 'Copié ✓' : 'Copier'}
            </Button>
            <Button variant="outline" size="sm" onClick={regenerate} disabled={busy === 'code'} className="flex-1 lg:flex-none">
              {busy === 'code' ? '…' : 'Régénérer'}
            </Button>
          </div>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5 lg:gap-4">
        <div className="flex items-center justify-between">
          <CardTitle>Membres · {active.length}</CardTitle>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="hidden rounded-[10px] bg-brand px-4 py-[9px] text-[13px] font-bold text-white hover:bg-brand-darker lg:block"
          >
            + Inviter un membre
          </button>
        </div>
        <Button
          onClick={() => setInviteOpen(true)}
          size="compact" className="lg:hidden"
        >
          + Inviter un membre
        </Button>

        <ul className="flex flex-col gap-2.5">
          {[...pending, ...active].map((m, i) => {
            const isMe = m.userId === me;
            const isPending = m.status === 'pending';
            const lastAdmin = m.role === 'admin' && adminCount <= 1;
            return (
              <li key={m.userId} className="flex flex-wrap items-center gap-3 rounded-[14px] bg-surface p-3 lg:gap-3.5 lg:px-3.5 lg:py-3">
                <Avatar m={m} index={i} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold text-ink lg:text-[14px]">
                    {m.firstName} {m.lastName}
                    {isMe && ' (vous)'}
                  </p>
                  <p className="text-[11px] text-ink-faint lg:text-[12px]">
                    {isPending ? "En attente d'acceptation" : ROLE_LABEL[m.role]}
                  </p>
                </div>

                {isPending ? (
                  <div className="flex gap-3">
                    <Button
                      disabled={busy === m.userId}
                      onClick={() => run(m.userId, () => approveMember(household.id, m.userId))}
                      variant="link-success" size="text" className="text-[12.5px] disabled:opacity-50"
                    >
                      Accepter
                    </Button>
                    <Button
                      disabled={busy === m.userId}
                      onClick={() => run(m.userId, () => rejectMember(household.id, m.userId))}
                      variant="link-danger" size="text" className="text-[12.5px] disabled:opacity-50"
                    >
                      Refuser
                    </Button>
                  </div>
                ) : !isMe ? (
                  <div className="flex items-center gap-3">
                    <select
                      aria-label={`Rôle de ${m.firstName}`}
                      value={m.role}
                      disabled={busy === m.userId}
                      onChange={(e) =>
                        run(m.userId, () => updateMemberRole(household.id, m.userId, e.target.value as HouseholdRole), {
                          409: 'Il doit rester au moins un administrateur.',
                        })
                      }
                      className="rounded-full bg-line-soft px-3 py-1 text-[12px] font-bold text-ink-soft"
                    >
                      <option value="admin">Administrateur</option>
                      <option value="member">Membre</option>
                      <option value="guest">Invité</option>
                    </select>
                    <Button
                      onClick={() => setConfirmRemove(m.userId)}
                      variant="link-danger" size="text" className="text-[12.5px]"
                    >
                      Retirer
                    </Button>
                  </div>
                ) : (
                  lastAdmin && <span className="text-[11px] text-ink-faint">Seul admin</span>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <section className="flex flex-col gap-2.5 rounded-[18px] border border-danger-line bg-white p-5 lg:gap-4 lg:rounded-[20px] lg:p-7">
        <h2 className="font-display text-[14.5px] font-extrabold text-danger lg:text-[15.5px]">Supprimer le foyer</h2>
        <p className="text-[12.5px] text-ink-faint lg:text-[13px]">
          Supprime définitivement le foyer et toutes ses données pour tous les membres.
        </p>
        <Button
          onClick={() => setConfirmDelete(true)}
          variant="danger-outline" size="compact" className="lg:self-start"
        >
          Supprimer le foyer
        </Button>
      </section>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Inviter un membre">
        <p className="text-[13.5px] text-ink-soft">
          Envoyez ce code à la personne. Elle le saisit sur la page « Rejoindre un foyer », puis vous validez sa
          demande ici.
        </p>
        <InviteShare code={code} householdName={household.name} />
        <Button
          autoFocus
          onClick={() => setInviteOpen(false)}
          variant="link" size="text" className="text-[13px]"
        >
          Fermer
        </Button>
      </Modal>

      <ConfirmDialog
        open={removing !== undefined}
        title="Retirer ce membre ?"
        message={`${removing?.firstName ?? 'Ce membre'} n'aura plus accès au foyer « ${household.name} ». Il pourra le rejoindre à nouveau avec le code d'invitation.`}
        confirmLabel="Retirer"
        loadingLabel="Retrait…"
        danger
        loading={removing !== undefined && busy === removing.userId}
        onConfirm={() => removing && run(removing.userId, () => removeMember(household.id, removing.userId))}
        onCancel={() => setConfirmRemove(null)}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Supprimer le foyer ?"
        message={`Le foyer « ${household.name} » et toutes ses données seront supprimés définitivement, pour tous les membres.`}
        confirmLabel="Supprimer"
        loadingLabel="Suppression…"
        danger
        loading={busy === 'delete'}
        onConfirm={async () => {
          setBusy('delete');
          setError(null);
          try {
            await deleteHousehold(household.id);
            router.replace('/foyer');
          } catch (err) {
            setError(frenchError(err));
            setBusy(null);
            setConfirmDelete(false);
          }
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </main>
    </div>
  );
}

function FoyerSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Chargement des paramètres du foyer"
      className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12"
    >
      <Skeleton className="h-6 w-56" />
      <Skeleton className="h-4 w-64" />
      {[0, 1].map((i) => (
        <Card key={i} className="flex flex-col gap-3">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-11 w-full" />
        </Card>
      ))}
      <Card className="flex flex-col gap-3">
        <Skeleton className="h-3.5 w-28" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-[14px] bg-surface p-3">
            <Skeleton round className="size-8 shrink-0 lg:size-9" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-2.5 w-20" />
            </div>
          </div>
        ))}
      </Card>
    </main>
  );
}

export default function FoyerSettingsPage() {
  return (
    <Suspense fallback={null}>
      <FoyerSettings />
    </Suspense>
  );
}
