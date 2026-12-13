'use client';

import { useEffect, useState } from 'react';
import {
  authApi,
  GenerateTwoFactorResponse,
  UserSessionView,
  SecurityAuditLogView,
} from '@/lib/api/auth.api';
import { ApiError, frenchError } from '@/lib/errors';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardTitle } from '@/components/ui/Card';
import { Modal } from '@/components/ui/modal/Modal';

const label = 'mb-1.5 block text-[13px] font-semibold text-ink';

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: 'Connexion réussie',
  LOGIN_FAILED: 'Tentative de connexion échouée',
  LOGOUT: 'Déconnexion',
  '2FA_ENABLED': 'Double authentification activée',
  '2FA_DISABLED': 'Double authentification désactivée',
  PASSWORD_RESET_REQUESTED: 'Demande de réinitialisation de mot de passe',
  PASSWORD_RESET_COMPLETED: 'Mot de passe réinitialisé avec succès',
  PASSWORD_CHANGED: 'Mot de passe modifié',
  GOOGLE_LINKED: 'Compte Google associé',
  GOOGLE_UNLINKED: 'Compte Google dissocié',
  SESSION_REVOKED: 'Appareil déconnecté à distance',
  ALL_OTHER_SESSIONS_REVOKED: 'Toutes les autres sessions déconnectées',
};

interface SecurityCardProps {
  refreshTrigger?: number;
  hasPassword?: boolean;
  onTwoFactorStatusChange?: (enabled: boolean) => void;
  onHasPasswordChange?: (hasPassword: boolean) => void;
}

export function SecurityCard({
  refreshTrigger = 0,
  hasPassword = true,
  onTwoFactorStatusChange,
  onHasPasswordChange,
}: SecurityCardProps) {
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [googleLinked, setGoogleLinked] = useState(false);
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [isUnlinkingGoogle, setIsUnlinkingGoogle] = useState(false);
  const [unlinkPassword, setUnlinkPassword] = useState('');
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleSuccess, setGoogleSuccess] = useState<string | null>(null);
  const [loading2fa, setLoading2fa] = useState(false);
  const [qrData, setQrData] = useState<GenerateTwoFactorResponse | null>(null);
  const [activationCode, setActivationCode] = useState('');
  const [deactivationCode, setDeactivationCode] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [copied, setCopied] = useState(false);

  const [sessions, setSessions] = useState<UserSessionView[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [logs, setLogs] = useState<SecurityAuditLogView[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const refreshSessions = () => {
    setLoadingSessions(true);
    authApi
      .getSessions()
      .then(setSessions)
      .catch((e) => setLoadError(frenchError(e)))
      .finally(() => setLoadingSessions(false));
  };

  const refreshLogs = () => {
    setLoadingLogs(true);
    authApi
      .getSecurityLogs()
      .then(setLogs)
      .catch((e) => setLoadError(frenchError(e)))
      .finally(() => setLoadingLogs(false));
  };

  useEffect(() => {
    authApi
      .getMe()
      .then((me) => {
        const enabled = !!me.twoFactorEnabled;
        const passwordSet = me.hasPassword !== false;
        setTwoFactorEnabled(enabled);
        setGoogleLinked(!!me.googleLinked);
        onTwoFactorStatusChange?.(enabled);
        onHasPasswordChange?.(passwordSet);

        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const googleStatus = params.get('google');
          if (googleStatus === 'linked') {
            setGoogleSuccess('Compte Google associé avec succès.');
            window.history.replaceState({}, '', '/parametres/securite');
          } else if (googleStatus === 'already_linked') {
            setGoogleError(
              'Ce compte Google est déjà associé à un autre utilisateur.',
            );
            window.history.replaceState({}, '', '/parametres/securite');
          } else if (googleStatus === 'error') {
            setGoogleError("Impossible d'associer ce compte Google.");
            window.history.replaceState({}, '', '/parametres/securite');
          }
        }
      })
      .catch((e) => setLoadError(frenchError(e)));
  }, [onTwoFactorStatusChange, onHasPasswordChange]);

  useEffect(() => {
    let active = true;

    authApi
      .getSessions()
      .then((data) => {
        if (active) setSessions(data);
      })
      .catch((e) => {
        if (active) setLoadError(frenchError(e));
      })
      .finally(() => {
        if (active) setLoadingSessions(false);
      });

    authApi
      .getSecurityLogs()
      .then((data) => {
        if (active) setLogs(data);
      })
      .catch((e) => {
        if (active) setLoadError(frenchError(e));
      })
      .finally(() => {
        if (active) setLoadingLogs(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  const handleLinkGoogle = async () => {
    setGoogleError(null);
    setGoogleSuccess(null);
    setLinkingGoogle(true);
    try {
      await authApi.startGoogleLink();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '');
      if (!apiUrl) {
        throw new Error('Configuration API manquante');
      }
      window.location.assign(
        new URL(`${apiUrl}/auth/google`, window.location.origin).toString(),
      );
    } catch (e) {
      setGoogleError(frenchError(e));
      setLinkingGoogle(false);
    }
  };

  const handleConfirmUnlinkGoogle = async () => {
    if (!unlinkPassword) return;
    setGoogleError(null);
    setGoogleSuccess(null);
    setLinkingGoogle(true);
    try {
      await authApi.unlinkGoogle(unlinkPassword);
      setGoogleLinked(false);
      setIsUnlinkingGoogle(false);
      setUnlinkPassword('');
      setGoogleSuccess('Compte Google dissocié avec succès.');
      refreshLogs();
    } catch (e) {
      setGoogleError(e instanceof ApiError ? e.message : frenchError(e));
    } finally {
      setLinkingGoogle(false);
    }
  };

  const handleStartActivation = async () => {
    setError(null);
    setSuccess(null);
    setLoading2fa(true);
    try {
      const data = await authApi.generateTwoFactor();
      setQrData(data);
      setIsActivating(true);
    } catch (e) {
      setError(frenchError(e));
    } finally {
      setLoading2fa(false);
    }
  };

  const handleConfirmActivation = async () => {
    if (!qrData || activationCode.length !== 6) return;
    setError(null);
    setSuccess(null);
    setLoading2fa(true);
    try {
      await authApi.enableTwoFactor(activationCode);
      setTwoFactorEnabled(true);
      onTwoFactorStatusChange?.(true);
      setIsActivating(false);
      setQrData(null);
      setActivationCode('');
      setSuccess('Double authentification activée avec succès.');
      refreshLogs();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : frenchError(e));
    } finally {
      setLoading2fa(false);
    }
  };

  const handleConfirmDeactivation = async () => {
    if (deactivationCode.length !== 6) return;
    setError(null);
    setSuccess(null);
    setLoading2fa(true);
    try {
      await authApi.disableTwoFactor(deactivationCode);
      setTwoFactorEnabled(false);
      onTwoFactorStatusChange?.(false);
      setIsDeactivating(false);
      setDeactivationCode('');
      setSuccess('Double authentification désactivée.');
      refreshLogs();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : frenchError(e));
    } finally {
      setLoading2fa(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setError(null);
    setSuccess(null);
    setRevokingId(sessionId);
    try {
      await authApi.revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setSuccess('Appareil déconnecté.');
      refreshSessions();
      refreshLogs();
    } catch (e) {
      setError(frenchError(e));
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllOther = async () => {
    setError(null);
    setSuccess(null);
    setLoadingSessions(true);
    try {
      await authApi.revokeAllOtherSessions();
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      setSuccess('Toutes les autres sessions ont été déconnectées.');
      refreshSessions();
      refreshLogs();
    } catch (e) {
      setError(frenchError(e));
    } finally {
      setLoadingSessions(false);
    }
  };

  const copySecret = async () => {
    if (!qrData?.secret) return;
    try {
      await navigator.clipboard.writeText(qrData.secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Impossible de copier la clé dans le presse-papiers.');
    }
  };

  const formatDate = (dateStr: string | Date) => {
    try {
      return new Date(dateStr).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(dateStr);
    }
  };

  const getDeviceIcon = (ua: string) => {
    const isMobile = /mobile|iphone|android|ipad/i.test(ua);
    if (isMobile) {
      return (
        <svg className="size-5 text-ink-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      );
    }
    return (
      <svg className="size-5 text-ink-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    );
  };

  const formatUserAgent = (ua: string) => {
    if (!ua || ua === 'Inconnu' || ua === 'Navigateur Web') return 'Navigateur Web';
    if (/iphone/i.test(ua)) return 'Safari sur iPhone';
    if (/ipad/i.test(ua)) return 'Safari sur iPad';
    if (/android/i.test(ua)) return 'Chrome sur Android';
    if (/macintosh|mac os/i.test(ua)) {
      if (/chrome/i.test(ua)) return 'Chrome sur macOS';
      if (/safari/i.test(ua)) return 'Safari sur macOS';
      if (/firefox/i.test(ua)) return 'Firefox sur macOS';
      return 'Navigateur sur macOS';
    }
    if (/windows/i.test(ua)) {
      if (/chrome/i.test(ua)) return 'Chrome sur Windows';
      if (/firefox/i.test(ua)) return 'Firefox sur Windows';
      if (/edge/i.test(ua)) return 'Edge sur Windows';
      return 'Navigateur sur Windows';
    }
    if (/linux/i.test(ua)) return 'Linux';
    return ua.slice(0, 30);
  };

  return (
    <section className="flex flex-col gap-6">
      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {loadError}
        </div>
      )}
      <Card as="div" breakpoint="sm" className="space-y-5">
        <div className="flex items-center justify-between border-b border-line-soft pb-3">
          <div>
            <CardTitle breakpoint="sm">Connexion via Google</CardTitle>
            <p className="mt-0.5 text-[13px] text-ink-faint">
              Associez votre compte Google pour vous connecter plus rapidement.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
              googleLinked
                ? 'bg-success-soft text-success'
                : 'bg-surface-alt text-ink-soft'
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                googleLinked ? 'bg-success' : 'bg-ink-soft'
              }`}
            />
            {googleLinked ? 'Associé' : 'Non associé'}
          </span>
        </div>

        {googleError && (
          <div role="alert" className="rounded-xl border border-danger-line bg-white p-3 text-sm text-danger">
            {googleError}
          </div>
        )}
        {googleSuccess && (
          <div role="status" className="rounded-xl bg-white p-3 text-sm text-ink">
            {googleSuccess}
          </div>
        )}

        {googleLinked ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-[13px] text-ink-soft">
                {hasPassword
                  ? 'Votre compte est relié à Google. Vous pouvez vous connecter par e-mail ou via « Continuer avec Google ».'
                  : 'Votre compte est relié à Google. Pour pouvoir dissocier Google, définissez d’abord un mot de passe ci-dessus.'}
              </span>
              {hasPassword && !isUnlinkingGoogle && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setGoogleError(null);
                    setIsUnlinkingGoogle(true);
                  }}
                >
                  Dissocier
                </Button>
              )}
            </div>

            {hasPassword && isUnlinkingGoogle && (
              <div className="rounded-xl border border-line bg-surface p-4 flex flex-col gap-3 max-w-sm">
                <label htmlFor="googleUnlinkPassword" className={label}>
                  Confirmez avec votre mot de passe actuel
                </label>
                <Input
                  id="googleUnlinkPassword"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={unlinkPassword}
                  onChange={(e) => setUnlinkPassword(e.target.value)}
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="danger"
                    onClick={handleConfirmUnlinkGoogle}
                    loading={linkingGoogle}
                    disabled={!unlinkPassword}
                  >
                    Confirmer
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setIsUnlinkingGoogle(false);
                      setUnlinkPassword('');
                    }}
                  >
                    Annuler
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[13px] text-ink-soft">
              Aucun compte Google n&apos;est encore associé à ce compte.
            </span>
            <Button
              type="button"
              variant="secondary"
              onClick={handleLinkGoogle}
              loading={linkingGoogle}
            >
              <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3h3.88c2.27-2.09 3.665-5.17 3.665-9.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.09C3.29 21.43 7.37 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.32c-.25-.72-.38-1.49-.38-2.32s.13-1.6.38-2.32V6.59H1.26C.46 8.18 0 9.99 0 12s.46 3.82 1.26 5.41l4.02-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.29 2.57 1.26 6.59l4.02 3.09c.95-2.83 3.6-4.93 6.72-4.93z"
                />
              </svg>
              Associer avec Google
            </Button>
          </div>
        )}
      </Card>

      <Card as="div" breakpoint="sm" className="space-y-5">
        <div className="flex items-center justify-between border-b border-line-soft pb-3">
          <div>
            <CardTitle breakpoint="sm">Double Authentification (2FA)</CardTitle>
            <p className="mt-0.5 text-[13px] text-ink-faint">
              Sécurisez votre compte avec une application TOTP (Google Authenticator, Authy).
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
              twoFactorEnabled
                ? 'bg-success-soft text-success'
                : 'bg-surface-alt text-ink-soft'
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                twoFactorEnabled ? 'bg-success' : 'bg-ink-soft'
              }`}
            />
            {twoFactorEnabled ? 'Activé' : 'Désactivé'}
          </span>
        </div>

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

        {!twoFactorEnabled && !isActivating && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[13px] text-ink-soft">
              Votre compte est protégé par un seul facteur (mot de passe).
            </span>
            <Button
              type="button"
              variant="primary"
              onClick={handleStartActivation}
              loading={loading2fa}
            >
              Activer le 2FA
            </Button>
          </div>
        )}

        <Modal
          open={Boolean(isActivating && qrData)}
          onClose={() => {
            setIsActivating(false);
            setQrData(null);
            setActivationCode('');
          }}
          title="Activer la double authentification"
        >
          {qrData && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-3">
                <span className="text-sm font-bold text-ink">
                  1. Scannez le QR Code avec votre application d&apos;authentification
                </span>
                <div className="flex flex-col items-center gap-4">
                  <div className="p-3 bg-white border border-line rounded-xl shadow-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrData.qrCodeUrl} alt="QR Code 2FA" className="size-40" />
                  </div>
                  <div className="flex flex-col gap-2 w-full text-center">
                    <span className="text-xs font-semibold text-ink-faint">
                      Ou saisissez la clé manuellement :
                    </span>
                    <code className="p-2 rounded-lg bg-surface border border-line text-xs font-mono break-all text-ink">
                      {qrData.secret}
                    </code>
                    <button
                      type="button"
                      onClick={copySecret}
                      className="text-xs font-bold text-brand hover:underline cursor-pointer"
                    >
                      {copied ? 'Clé copiée !' : 'Copier la clé'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <label htmlFor="twoFactorActivationCode" className={label}>
                  2. Entrez le code à 6 chiffres généré
                </label>
                <Input
                  id="twoFactorActivationCode"
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  value={activationCode}
                  onChange={(e) =>
                    setActivationCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  className="text-center font-mono tracking-widest text-lg"
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={handleConfirmActivation}
                    loading={loading2fa}
                    disabled={activationCode.length !== 6}
                  >
                    Confirmer
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      setIsActivating(false);
                      setQrData(null);
                      setActivationCode('');
                    }}
                  >
                    Annuler
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Modal>

        {twoFactorEnabled && !isDeactivating && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[13px] text-ink-soft">
              Votre compte est protégé par la double authentification TOTP.
            </span>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsDeactivating(true)}
            >
              Désactiver le 2FA
            </Button>
          </div>
        )}

        <Modal
          open={isDeactivating}
          onClose={() => {
            setIsDeactivating(false);
            setDeactivationCode('');
          }}
          title="Désactiver la double authentification"
        >
          <div className="flex flex-col gap-4">
            <label htmlFor="twoFactorDeactivationCode" className={label}>
              Entrez votre code à 6 chiffres pour confirmer la désactivation :
            </label>
            <Input
              id="twoFactorDeactivationCode"
              type="text"
              maxLength={6}
              placeholder="123456"
              value={deactivationCode}
              onChange={(e) =>
                setDeactivationCode(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              className="text-center font-mono tracking-widest text-lg"
            />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="danger"
                className="flex-1"
                onClick={handleConfirmDeactivation}
                loading={loading2fa}
                disabled={deactivationCode.length !== 6}
              >
                Désactiver
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  setIsDeactivating(false);
                  setDeactivationCode('');
                }}
              >
                Annuler
              </Button>
            </div>
          </div>
        </Modal>
      </Card>

      <Card as="div" breakpoint="sm" className="space-y-4">
        <div className="flex items-center justify-between border-b border-line-soft pb-3">
          <div>
            <CardTitle breakpoint="sm">Mes Appareils Connectés</CardTitle>
            <p className="mt-0.5 text-[13px] text-ink-faint">
              Sessions actives sur votre compte Homee&apos;z.
            </p>
          </div>
          {sessions.length > 1 && (
            <button
              type="button"
              onClick={handleRevokeAllOther}
              disabled={loadingSessions}
              className="text-[12.5px] font-bold text-danger enabled:hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              Déconnecter les autres appareils
            </button>
          )}
        </div>

        {loadingSessions && sessions.length === 0 ? (
          <p className="text-[13px] text-ink-faint">Chargement des sessions…</p>
        ) : sessions.length === 0 ? (
          <p className="text-[13px] text-ink-faint">Aucune session enregistrée.</p>
        ) : (
          <div className="flex flex-col divide-y divide-line-faint">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3.5">
                  <div className="p-2.5 rounded-xl bg-surface border border-line">
                    {getDeviceIcon(sess.userAgent)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-ink">
                        {formatUserAgent(sess.userAgent)}
                      </span>
                      {sess.isCurrent && (
                        <span className="bg-brand-wash text-brand text-[11px] font-bold px-2 py-0.5 rounded-full">
                          Cet appareil
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-ink-faint">
                      {sess.ipAddress} • Actif le {formatDate(sess.lastActiveAt)}
                    </span>
                  </div>
                </div>

                {!sess.isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(sess.id)}
                    disabled={revokingId === sess.id}
                    className="text-xs font-bold text-danger border border-danger-line enabled:hover:bg-danger-tint rounded-lg px-2.5 py-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {revokingId === sess.id ? 'Déconnexion…' : 'Déconnecter'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card as="div" breakpoint="sm" className="space-y-4">
        <div className="border-b border-line-soft pb-3">
          <CardTitle breakpoint="sm">Journal d&apos;Activité & Sécurité</CardTitle>
          <p className="mt-0.5 text-[13px] text-ink-faint">
            Historique des derniers événements de sécurité sur votre compte.
          </p>
        </div>

        {loadingLogs && logs.length === 0 ? (
          <p className="text-[13px] text-ink-faint">Chargement de l&apos;historique…</p>
        ) : logs.length === 0 ? (
          <p className="text-[13px] text-ink-faint">Aucun événement récent.</p>
        ) : (
          <div className="flex flex-col divide-y divide-line-faint">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between py-2.5 first:pt-1 last:pb-1"
              >
                <div className="flex flex-col">
                  <span className="text-[13.5px] font-medium text-ink">
                    {ACTION_LABELS[log.action] || log.action}
                  </span>
                  <span className="text-xs text-ink-faint">
                    IP : {log.ipAddress} • {formatUserAgent(log.userAgent)}
                  </span>
                </div>
                <span className="text-xs text-ink-faint shrink-0">
                  {formatDate(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
