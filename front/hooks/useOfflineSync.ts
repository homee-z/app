"use client";

import { useContext, useEffect, useSyncExternalStore } from "react";
import { AuthContext } from "@/components/context/AuthProvider";
import {
  flushOfflineQueue,
  getSyncState,
  isBrowserOnline,
  refreshPendingCount,
  setOfflineUserId,
  subscribeSyncState,
  updateOnlineStatus,
  type OfflineSyncState,
} from "@/lib/offline/offline-sync";

const SERVER_SNAPSHOT: OfflineSyncState = {
  isOnline: true,
  pendingCount: 0,
  isSyncing: false,
  lastSyncError: null,
  lastSyncedAt: null,
};

function getServerSnapshot(): OfflineSyncState {
  return SERVER_SNAPSHOT;
}

/**
 * Tracks network connectivity and the IndexedDB offline mutation queue,
 * automatically replaying pending changes when the connection comes back.
 */
export function useOfflineSync() {
  const user = useContext(AuthContext);
  const syncState = useSyncExternalStore(
    subscribeSyncState,
    getSyncState,
    getServerSnapshot,
  );

  useEffect(() => {
    setOfflineUserId(user?.id ?? null);
    void refreshPendingCount();
  }, [user?.id]);

  useEffect(() => {
    updateOnlineStatus(isBrowserOnline());
    void refreshPendingCount().then((count) => {
      if (count > 0 && isBrowserOnline()) {
        void flushOfflineQueue();
      }
    });

    const handleOnline = () => {
      updateOnlineStatus(true);
      void flushOfflineQueue();
    };

    const handleOffline = () => {
      updateOnlineStatus(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && isBrowserOnline()) {
        void flushOfflineQueue();
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return {
    ...syncState,
    syncNow: flushOfflineQueue,
  };
}

