'use client';

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  deleteAvatar,
  getNotificationPreferences,
  getProfile,
  getPushPublicKey,
  registerPushSubscription,
  removePushSubscription,
  sendTestPushNotification,
  updateNotificationPreferences,
  updateProfile,
  uploadAvatar,
} from '@/lib/api/users.api';
import { type NotificationPreferences, type UserProfile } from '@/types/user.types';
import { HouseholdsCard } from './households-card';
import { UnauthorizedError } from '@/lib/errors';
import {
  subscribeDeviceToPush,
  unsubscribeDeviceFromPush,
} from '@/lib/pwa/push';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const NOTIFICATION_OPTIONS: { key: keyof NotificationPreferences; label: string }[] = [
  { key: 'weeklySummary', label: 'Résumé hebdomadaire' },
  { key: 'pushEnabled', label: 'Notifications push' },
  { key: 'choreReminders', label: 'Rappels de corvées' },
];

const card = 'rounded-[18px] bg-white p-5 sm:rounded-[20px] sm:p-7';
const cardTitle = 'font-display font-extrabold text-[15px] text-ink sm:text-base';
const label = 'mb-1.5 block text-[13px] font-semibold text-ink';
const field =
  'w-full rounded-[10px] border border-line bg-surface px-3.5 py-3 text-sm text-black focus:outline-none focus:ring-2 focus:ring-brand sm:text-[14.5px]';

export default function ProfilPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushTesting, setPushTesting] = useState(false);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const fill = (p: UserProfile) => {
    setProfile(p);
    setFirstName(p.firstName);
    setLastName(p.lastName);
    setEmail(p.email);
  };

  const handleError = (err: unknown) => {
    if (err instanceof UnauthorizedError) {
      router.push('/login');
      return;
    }
    setError(err instanceof Error ? err.message : 'Une erreur est survenue');
  };

  useEffect(() => {
    getProfile().then(fill).catch(handleError).finally(() => setLoading(false));
    getNotificationPreferences()
      .then(setPrefs)
      .catch(() => setPrefsError('Impossible de charger vos préférences.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onAvatarSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setAvatarError('La photo doit être au format JPG ou PNG.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('La photo ne doit pas dépasser 2 Mo.');
      return;
    }
    setAvatarBusy(true);
    try {
      setProfile(await uploadAvatar(file));
    } catch (err) {
      if (err instanceof UnauthorizedError) return handleError(err);
      setAvatarError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setAvatarBusy(false);
    }
  };

  const onAvatarRemove = async () => {
    setAvatarError(null);
    setAvatarBusy(true);
    try {
      setProfile(await deleteAvatar());
    } catch (err) {
      if (err instanceof UnauthorizedError) return handleError(err);
      setAvatarError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setAvatarBusy(false);
    }
  };

  const togglePref = async (key: keyof NotificationPreferences) => {
    if (!prefs || (key === 'pushEnabled' && pushBusy)) return;
    const previous = prefs;
    const nextValue = !prefs[key];
    setPrefsError(null);
    setPushStatus(null);
    setPrefs({ ...prefs, [key]: nextValue });

    try {
      if (key === 'pushEnabled') {
        setPushBusy(true);
        if (nextValue) {
          const { publicKey } = await getPushPublicKey();
          if (!publicKey) {
            throw new Error(
              "Les notifications push ne sont pas encore configurées sur le serveur.",
            );
          }
          const subscription = await subscribeDeviceToPush(publicKey);
          await registerPushSubscription(subscription);
          setPushStatus('Notifications push activées sur cet appareil.');
        } else {
          const endpoint = await unsubscribeDeviceFromPush();
          if (endpoint) {
            await removePushSubscription(endpoint);
          }
          setPushStatus('Notifications push désactivées.');
        }
      }

      setPrefs(await updateNotificationPreferences({ [key]: nextValue }));
    } catch (err) {
      setPrefs(previous);
      if (err instanceof UnauthorizedError) return handleError(err);
      setPrefsError(
        err instanceof Error && err.message
          ? err.message
          : "Impossible d'enregistrer ce réglage. Réessayez.",
      );
    } finally {
      if (key === 'pushEnabled') setPushBusy(false);
    }
  };

  const handleTestPush = async () => {
    if (pushTesting) return;
    setPrefsError(null);
    setPushStatus(null);
    setPushTesting(true);

    try {
      const res = await sendTestPushNotification();
      if (!res.configured) {
        setPrefsError(
          "Les clés VAPID ne sont pas configurées sur le serveur.",
        );
      } else if (res.sent === 0) {
        setPrefsError(
          "Aucun appareil actif trouvé. Désactivez puis réactivez « Notifications push » sur cet appareil.",
        );
      } else {
        setPushStatus(
          `Notification test envoyée (${res.sent} appareil${res.sent > 1 ? 's' : ''}).`,
        );
      }
    } catch (err) {
      if (err instanceof UnauthorizedError) return handleError(err);
      setPrefsError("Impossible d'envoyer la notification test.");
    } finally {
      setPushTesting(false);
    }
  };

  const isEmailChanged =
    Boolean(profile) &&
    email.trim().toLowerCase() !== profile!.email.toLowerCase();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const updated = await updateProfile({
        firstName,
        lastName,
        email,
        ...(isEmailChanged ? { currentPassword } : {}),
      });
      fill(updated);
      setCurrentPassword('');
      setSuccess(
        isEmailChanged && !updated.isVerified
          ? 'Profil mis à jour. Un email de confirmation a été envoyé à votre nouvelle adresse.'
          : 'Profil mis à jour.',
      );
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="p-8 text-ink-faint">Chargement…</p>;

  return (
    <div className="min-h-screen bg-surface">
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 sm:gap-7 sm:px-6 sm:pb-20 sm:pt-12">
        <header>
          <h1 className="font-display font-extrabold text-[21px] text-ink sm:text-[26px]">
            Paramètres du profil
          </h1>
          <nav className="mt-1 flex gap-[18px] sm:gap-5">
            <span className="border-b-2 border-brand pb-1.5 text-[13px] font-bold text-brand sm:text-[13.5px]">
              Profil
            </span>
            <Link
              href="/parametres/securite"
              className="pb-1.5 text-[13px] font-semibold text-ink-faint sm:text-[13.5px]"
            >
              Sécurité
            </Link>
            <Link
              href="/parametres/foyer"
              className="pb-1.5 text-[13px] font-semibold text-ink-faint sm:text-[13.5px]"
            >
              Foyer
            </Link>
          </nav>
        </header>

        {error && (
          <div role="alert" className="rounded-xl border border-danger-line bg-white p-3 text-sm text-danger">
            {error}
          </div>
        )}
        {success && (
          <div role="status" className="rounded-xl bg-white p-3 text-sm text-ink">
            {success}
          </div>
        )}

        <section className={`${card} flex flex-col gap-3`}>
          <div className="flex items-center gap-3.5 sm:gap-5">
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand text-lg font-bold text-white sm:size-[76px] sm:text-2xl">
              {profile?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatarUrl} alt="" className="size-full object-cover" />
              ) : (
                profile?.firstName?.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display font-extrabold text-[14.5px] text-ink sm:truncate sm:text-base">
                {profile?.name}
              </p>
              <p className="text-[12.5px] text-ink-faint sm:text-[13px]">JPG ou PNG, 2 Mo max.</p>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png"
              className="hidden"
              onChange={onAvatarSelected}
            />
            <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={avatarBusy}
                className="rounded-xl border border-line px-3.5 py-2 text-[12.5px] font-bold text-ink-strong disabled:opacity-50 sm:px-[18px] sm:py-[11px] sm:text-[13.5px]"
              >
                {avatarBusy ? 'Envoi…' : 'Changer la photo'}
              </button>
              {profile?.avatarUrl && (
                <button
                  type="button"
                  onClick={onAvatarRemove}
                  disabled={avatarBusy}
                  className="text-[12.5px] font-bold text-ink-faint underline disabled:opacity-50 sm:text-[13px]"
                >
                  Retirer
                </button>
              )}
            </div>
          </div>
          {avatarError && (
            <p role="alert" className="text-[13px] text-danger">
              {avatarError}
            </p>
          )}
        </section>

        <form onSubmit={handleSubmit} className={`${card} flex flex-col gap-3.5 sm:gap-[18px]`}>
          <h2 className={cardTitle}>Informations</h2>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="firstName" className={label}>Prénom</label>
              <input id="firstName" className={field} required maxLength={100}
                value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </div>
            <div>
              <label htmlFor="lastName" className={label}>Nom</label>
              <input id="lastName" className={field} required maxLength={100}
                value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
          </div>
          <div>
            <label htmlFor="email" className={label}>Adresse email</label>
            <input id="email" type="email" className={field} required
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {isEmailChanged && (
            <div>
              <label htmlFor="currentPassword" className={label}>
                Mot de passe actuel (requis pour modifier votre email)
              </label>
              <input
                id="currentPassword"
                type="password"
                className={field}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-brand px-[22px] py-3 text-sm font-bold text-white disabled:opacity-60 sm:w-fit"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </form>

        {profile && <HouseholdsCard userId={profile.id} />}

        <section className={`${card} space-y-3.5`}>
          <h2 className={cardTitle}>Notifications</h2>
          {NOTIFICATION_OPTIONS.map(({ key, label }) => {
            const on = Boolean(prefs?.[key]);
            return (
              <div key={key} className="flex items-center justify-between">
                <span id={`pref-${key}`} className="text-[13.5px] text-ink">
                  {label}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-labelledby={`pref-${key}`}
                  disabled={!prefs || (key === 'pushEnabled' && pushBusy)}
                  onClick={() => togglePref(key)}
                  className={`flex h-[22px] w-[38px] items-center rounded-full p-[3px] transition-colors disabled:opacity-50 ${on ? 'justify-end bg-brand' : 'justify-start bg-line'}`}
                >
                  <span className="size-4 rounded-full bg-white" />
                </button>
              </div>
            );
          })}
          {prefs?.pushEnabled && (
            <div className="pt-1">
              <button
                type="button"
                disabled={pushTesting || pushBusy}
                onClick={() => void handleTestPush()}
                className="rounded-xl border border-line bg-surface px-3.5 py-2 text-[12.5px] font-bold text-ink-strong transition-colors hover:bg-surface-alt disabled:opacity-50"
              >
                {pushTesting ? 'Envoi…' : 'Envoyer une notification test'}
              </button>
            </div>
          )}
          {pushStatus && (
            <p role="status" className="text-[13px] text-ink">
              {pushStatus}
            </p>
          )}
          {prefsError && (
            <p role="alert" className="text-[13px] text-danger">
              {prefsError}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
