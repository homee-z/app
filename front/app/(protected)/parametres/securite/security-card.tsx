'use client';

import { useEffect, useState } from 'react';
import {
  authApi,
  UserSessionView,
  SecurityAuditLogView,
} from '@/lib/api/auth.api';
import { frenchError } from '@/lib/errors';

const card = 'rounded-[18px] bg-white p-5 sm:rounded-[20px] sm:p-7';
const cardTitle = 'font-display font-extrabold text-[15px] text-[#20241b] sm:text-base';

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: 'Connexion réussie',
  LOGIN_FAILED: 'Tentative de connexion échouée',
  LOGOUT: 'Déconnexion',
  PASSWORD_RESET_REQUESTED: 'Demande de réinitialisation de mot de passe',
  PASSWORD_RESET_COMPLETED: 'Mot de passe réinitialisé avec succès',
  PASSWORD_CHANGED: 'Mot de passe modifié',
  SESSION_REVOKED: 'Appareil déconnecté à distance',
  ALL_OTHER_SESSIONS_REVOKED: 'Toutes les autres sessions déconnectées',
};

export function SecurityCard({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
  const [sessions, setSessions] = useState<UserSessionView[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [logs, setLogs] = useState<SecurityAuditLogView[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const refreshSessions = () => {
    setLoadingSessions(true);
    authApi
      .getSessions()
      .then(setSessions)
      .catch(() => {})
      .finally(() => setLoadingSessions(false));
  };

  const refreshLogs = () => {
    setLoadingLogs(true);
    authApi
      .getSecurityLogs()
      .then(setLogs)
      .catch(() => {})
      .finally(() => setLoadingLogs(false));
  };

  useEffect(() => {
    let active = true;

    authApi
      .getSessions()
      .then((data) => {
        if (active) setSessions(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSessions(false);
      });

    authApi
      .getSecurityLogs()
      .then((data) => {
        if (active) setLogs(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingLogs(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTrigger]);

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
        <svg className="size-5 text-[#8a8577]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      );
    }
    return (
      <svg className="size-5 text-[#8a8577]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
      {error && (
        <div role="alert" className="rounded-xl border border-[#f0d9d9] bg-white p-3 text-sm text-[#b23a3a]">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-xl bg-white p-3 text-sm text-[#20241b]">
          {success}
        </div>
      )}

      <div className={`${card} space-y-4`}>
        <div className="flex items-center justify-between border-b border-[#ece8e0] pb-3">
          <div>
            <h2 className={cardTitle}>Mes Appareils Connectés</h2>
            <p className="mt-0.5 text-[13px] text-[#8a8577]">
              Sessions actives sur votre compte Homee-z.
            </p>
          </div>
          {sessions.length > 1 && (
            <button
              type="button"
              onClick={handleRevokeAllOther}
              disabled={loadingSessions}
              className="text-[12.5px] font-bold text-[#b23a3a] hover:underline cursor-pointer disabled:opacity-60"
            >
              Déconnecter les autres appareils
            </button>
          )}
        </div>

        {loadingSessions && sessions.length === 0 ? (
          <p className="text-[13px] text-[#8a8577]">Chargement des sessions…</p>
        ) : sessions.length === 0 ? (
          <p className="text-[13px] text-[#8a8577]">Aucune session enregistrée.</p>
        ) : (
          <div className="flex flex-col divide-y divide-[#f0ece4]">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3.5">
                  <div className="p-2.5 rounded-xl bg-[#faf9f6] border border-[#e6e2da]">
                    {getDeviceIcon(sess.userAgent)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#20241b]">
                        {formatUserAgent(sess.userAgent)}
                      </span>
                      {sess.isCurrent && (
                        <span className="bg-[#faefea] text-[#c1622a] text-[11px] font-bold px-2 py-0.5 rounded-full">
                          Cet appareil
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#8a8577]">
                      {sess.ipAddress} • Actif le {formatDate(sess.lastActiveAt)}
                    </span>
                  </div>
                </div>

                {!sess.isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(sess.id)}
                    disabled={revokingId === sess.id}
                    className="text-xs font-bold text-[#b23a3a] border border-[#f0d9d9] hover:bg-red-50 rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {revokingId === sess.id ? 'Déconnexion…' : 'Déconnecter'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={`${card} space-y-4`}>
        <div className="border-b border-[#ece8e0] pb-3">
          <h2 className={cardTitle}>Journal d&apos;Activité & Sécurité</h2>
          <p className="mt-0.5 text-[13px] text-[#8a8577]">
            Historique des derniers événements de sécurité sur votre compte.
          </p>
        </div>

        {loadingLogs && logs.length === 0 ? (
          <p className="text-[13px] text-[#8a8577]">Chargement de l&apos;historique…</p>
        ) : logs.length === 0 ? (
          <p className="text-[13px] text-[#8a8577]">Aucun événement récent.</p>
        ) : (
          <div className="flex flex-col divide-y divide-[#f0ece4]">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between py-2.5 first:pt-1 last:pb-1"
              >
                <div className="flex flex-col">
                  <span className="text-[13.5px] font-medium text-[#20241b]">
                    {ACTION_LABELS[log.action] || log.action}
                  </span>
                  <span className="text-xs text-[#8a8577]">
                    IP : {log.ipAddress} • {formatUserAgent(log.userAgent)}
                  </span>
                </div>
                <span className="text-xs text-[#8a8577] shrink-0">
                  {formatDate(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

