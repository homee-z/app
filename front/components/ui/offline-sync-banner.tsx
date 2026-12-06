"use client";

import { useOfflineSync } from "@/hooks/useOfflineSync";

export function OfflineSyncBanner() {
  const { isOnline, pendingCount, isSyncing, lastSyncError, syncNow } =
    useOfflineSync();

  const shouldRender =
    !isOnline || pendingCount > 0 || isSyncing || Boolean(lastSyncError);

  if (!shouldRender) return null;

  const plural = pendingCount > 1 ? "s" : "";

  let toneClasses = "border-line bg-brand-wash text-ink";
  let message = "";

  if (!isOnline) {
    message =
      pendingCount > 0
        ? `Hors connexion — ${pendingCount} modification${plural} en attente de synchronisation.`
        : "Mode hors connexion — vos modifications seront enregistrées localement et synchronisées au retour du réseau.";
  } else if (isSyncing) {
    message = `Synchronisation de ${pendingCount} modification${plural} en cours…`;
  } else if (lastSyncError) {
    toneClasses = "border-danger-line bg-danger-soft text-danger";
    message = lastSyncError;
  } else if (pendingCount > 0) {
    message = `${pendingCount} modification${plural} en attente de synchronisation.`;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`border-b px-4 py-2.5 text-xs font-medium sm:px-6 ${toneClasses}`}
    >
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        {isOnline && pendingCount > 0 && !isSyncing && (
          <button
            type="button"
            onClick={() => void syncNow()}
            className="rounded-lg bg-brand px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          >
            Synchroniser maintenant
          </button>
        )}
      </div>
    </div>
  );
}

