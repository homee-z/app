'use client';

import { ChangeEvent, FormEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SettingsTabs } from '@/components/navigation/SettingsTabs';
import { useRouter } from 'next/navigation';
import {
  deleteAvatar,
  getNotificationPreferences,
  getProfile,
  getPushPublicKey,
  registerPushSubscription,
  removePushSubscription,
  updateNotificationPreferences,
  updateProfile,
  uploadAvatar,
} from '@/lib/api/users.api';
import { type NotificationPreferences, type UserProfile } from '@/types/user.types';
import { HouseholdsCard } from './households-card';
import { ApiError, UnauthorizedError, frenchError } from '@/lib/errors';
import {
  getDeviceLabel,
  getDevicePushHint,
  hasDevicePushSubscription,
  subscribeDeviceToPush,
  unsubscribeDeviceFromPush,
} from '@/lib/pwa/push';
import { Card, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { BrandLoader } from '@/components/ui/loading/BrandLoader';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const AVATAR_ERRORS = {
  400: 'La photo doit être au format JPG ou PNG et ne pas dépasser 2 Mo.',
  413: 'La photo ne doit pas dépasser 2 Mo.',
};

// Les erreurs levées par lib/pwa/push.ts sont déjà en français (Error simple).
// Celles de l'API ou du navigateur (DOMException…) sont traduites ou remplacées.
function prefsErrorMessage(err: unknown): string {
  if (err instanceof ApiError || err instanceof TypeError) return frenchError(err);
  if (err instanceof Error && err.name === 'Error' && err.message) return err.message;
  return "Impossible d'enregistrer ce réglage. Réessayez.";
}

const NOTIFICATION_OPTIONS: { key: keyof NotificationPreferences; label: string }[] = [
  { key: 'weeklySummary', label: 'Résumé hebdomadaire' },
  { key: 'choreReminders', label: 'Rappels de corvées' },
];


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
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const deviceLabel = useSyncExternalStore(
    () => () => {},
    getDeviceLabel,
    () => 'Cet appareil',
  );
  const devicePushHint = useSyncExternalStore(
    () => () => {},
    getDevicePushHint,
    () => null,
  );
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
    setError(
      frenchError(err, {
        400: 'Vérifiez vos informations : adresse email valide, 100 caractères maximum par champ.',
        403: 'Mot de passe actuel requis ou incorrect pour modifier l’adresse email.',
        409: 'Cette adresse email est déjà utilisée.',
      }),
    );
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
      router.refresh(); // met à jour la photo dans la barre de navigation
    } catch (err) {
      if (err instanceof UnauthorizedError) return handleError(err);
      setAvatarError(frenchError(err, AVATAR_ERRORS));
    } finally {
      setAvatarBusy(false);
    }
  };

  const onAvatarRemove = async () => {
    setAvatarError(null);
    setAvatarBusy(true);
    try {
      setProfile(await deleteAvatar());
      router.refresh();
    } catch (err) {
      if (err instanceof UnauthorizedError) return handleError(err);
      setAvatarError(frenchError(err, AVATAR_ERRORS));
    } finally {
      setAvatarBusy(false);
    }
  };

  useEffect(() => {
    void hasDevicePushSubscription()
      .then(setDeviceSubscribed)
      .catch(() => setDeviceSubscribed(false));
  }, []);

  const togglePref = async (key: keyof NotificationPreferences) => {
    if (!prefs) return;
    const previous = prefs;
    const nextValue = !prefs[key];
    setPrefsError(null);
    setPushStatus(null);
    setPrefs({ ...prefs, [key]: nextValue });

    try {
      setPrefs(await updateNotificationPreferences({ [key]: nextValue }));
    } catch (err) {
      setPrefs(previous);
      if (err instanceof UnauthorizedError) return handleError(err);
      setPrefsError(prefsErrorMessage(err));
    }
  };

  const handleToggleDevicePush = async (enable: boolean) => {
    if (!prefs || pushBusy) return;
    const previous = prefs;
    setPrefsError(null);
    setPushStatus(null);
    setPushBusy(true);

    try {
      if (enable) {
        const { publicKey } = await getPushPublicKey();
        if (!publicKey) {
          throw new Error(
            "Les notifications push ne sont pas encore configurées sur le serveur.",
          );
        }
        const subscription = await subscribeDeviceToPush(publicKey);
        await registerPushSubscription(subscription);
        setDeviceSubscribed(true);
        setPrefs(await updateNotificationPreferences({ pushEnabled: true }));
        setPushStatus(`Notifications push activées sur ${deviceLabel}.`);
      } else {
        const endpoint = await unsubscribeDeviceFromPush();
        if (endpoint) {
          await removePushSubscription(endpoint);
        }
        setDeviceSubscribed(false);
        setPrefs(await updateNotificationPreferences({ pushEnabled: false }));
        setPushStatus(`Notifications push désactivées sur ${deviceLabel}.`);
      }
    } catch (err) {
      setPrefs(previous);
      if (err instanceof UnauthorizedError) return handleError(err);
      setPrefsError(prefsErrorMessage(err));
    } finally {
      setPushBusy(false);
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

  if (loading) return <BrandLoader feature="parametres" label="Chargement…" />;

  return (
    <div>
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 sm:gap-7 sm:px-6 sm:pb-20 sm:pt-12">
        <header>
          <h1 className="font-display font-extrabold text-[21px] text-ink sm:text-[26px]">
            Paramètres du profil
          </h1>
          <SettingsTabs active="profil" />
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

        <Card breakpoint="sm" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3.5 sm:flex-nowrap sm:gap-5">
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
            <div className="flex w-full shrink-0 items-center gap-4 sm:w-auto sm:gap-2.5">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={avatarBusy}
                className="flex-1 rounded-xl border border-line px-3.5 py-2.5 text-[13px] font-bold text-ink-strong disabled:opacity-50 sm:flex-none sm:px-[18px] sm:py-[11px] sm:text-[13.5px]"
              >
                {avatarBusy ? 'Envoi…' : 'Changer la photo'}
              </button>
              {profile?.avatarUrl && (
                <Button
                  onClick={onAvatarRemove}
                  disabled={avatarBusy}
                  variant="link" size="text" className="text-[12.5px] underline disabled:opacity-50 sm:text-[13px]"
                >
                  Retirer
                </Button>
              )}
            </div>
          </div>
          {avatarError && (
            <p role="alert" className="text-[13px] text-danger">
              {avatarError}
            </p>
          )}
        </Card>

        <Card as="form" breakpoint="sm" onSubmit={handleSubmit} className="flex flex-col gap-3.5 sm:gap-[18px]">
          <CardTitle breakpoint="sm">Informations</CardTitle>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Input variant="compact" id="firstName" label="Prénom" required maxLength={100}
              value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            <Input variant="compact" id="lastName" label="Nom" required maxLength={100}
              value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <Input variant="compact" id="email" type="email" label="Adresse email" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
          {isEmailChanged && (
            <Input
              variant="compact"
              id="currentPassword"
              type="password"
              label="Mot de passe actuel (requis pour modifier votre email)"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-brand px-[22px] py-3 text-sm font-bold text-white disabled:opacity-60 sm:w-fit"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </Card>

        {profile && <HouseholdsCard userId={profile.id} />}

        <Card breakpoint="sm" className="space-y-4">
          <CardTitle breakpoint="sm">Notifications</CardTitle>

          <div className="flex flex-col gap-3 rounded-2xl border border-line-soft bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13.5px] font-semibold text-ink">
                  Notifications push
                </span>
                {prefs?.pushEnabled && deviceSubscribed ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-0.5 text-[11.5px] font-bold text-success">
                    <span className="size-1.5 rounded-full bg-success" />
                    Activées
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-alt px-2.5 py-0.5 text-[11.5px] font-bold text-ink-soft">
                    Désactivées
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[12.5px] text-ink-faint">
                Appareil actuel : {deviceLabel}
              </p>
              {devicePushHint && (
                <p className="mt-1 text-[12px] leading-relaxed text-pretty text-ink-soft">
                  {devicePushHint}
                </p>
              )}
            </div>

            {prefs?.pushEnabled && deviceSubscribed ? (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                loading={pushBusy}
                disabled={!prefs}
                aria-label="Désactiver les notifications push sur cet appareil"
                onClick={() => void handleToggleDevicePush(false)}
                className="shrink-0 self-start whitespace-nowrap sm:self-center"
              >
                Désactiver
              </Button>
            ) : (
              <Button
                type="button"
                size="xs"
                loading={pushBusy}
                disabled={!prefs}
                aria-label="Activer les notifications push sur cet appareil"
                onClick={() => void handleToggleDevicePush(true)}
                className="shrink-0 self-start whitespace-nowrap sm:self-center"
              >
                Activer
              </Button>
            )}
          </div>

          <div className="space-y-3 border-t border-line-soft pt-3">
            {NOTIFICATION_OPTIONS.map(({ key, label }) => {
              const on = Boolean(prefs?.[key]);
              return (
                <div key={key} className="flex items-center justify-between">
                  <span id={`pref-${key}`} className="text-[13.5px] text-ink">
                    {label}
                  </span>
                  <Switch
                    checked={on}
                    aria-labelledby={`pref-${key}`}
                    disabled={!prefs}
                    onChange={() => togglePref(key)}
                  />
                </div>
              );
            })}
          </div>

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
        </Card>
      </main>
    </div>
  );
}
