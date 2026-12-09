import { request } from "@/lib/api/api.client";
import { ApiError, UnauthorizedError } from "@/lib/errors";
import {
  clearOfflineStore,
  enqueueMutation,
  getCachedData,
  getPendingMutations,
  removeMutation,
  setCachedData,
  updateMutation,
  type OfflineMutationMethod,
  type QueuedMutation,
} from "./offline-db";

const MAX_REPLAY_ATTEMPTS = 5;

export interface OfflineSyncState {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastSyncError: string | null;
  lastSyncedAt: number | null;
}

export interface OfflineCacheResult<T> {
  data: T;
  fromCache: boolean;
  updatedAt: number;
}

export type OfflineMutationResult<T> =
  | { queued: true; mutation: QueuedMutation }
  | { queued: false; data: T };

type SyncListener = () => void;

const listeners = new Set<SyncListener>();
let syncInFlight: Promise<void> | null = null;
let activeUserId: string | null = null;

export function setOfflineUserId(userId: string | null): void {
  activeUserId = userId;
}

function belongsToActiveUser(mutation: QueuedMutation): boolean {
  if (!mutation.userId) return true;
  return activeUserId !== null && mutation.userId === activeUserId;
}

async function getActiveUserPendingMutations(): Promise<QueuedMutation[]> {
  const all = await getPendingMutations();
  return all.filter(belongsToActiveUser);
}

let state: OfflineSyncState = {
  isOnline: typeof navigator === "undefined" ? true : navigator.onLine,
  pendingCount: 0,
  isSyncing: false,
  lastSyncError: null,
  lastSyncedAt: null,
};

function emit(patch: Partial<OfflineSyncState>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) {
    listener();
  }
}

export function getSyncState(): OfflineSyncState {
  return state;
}

export function subscribeSyncState(listener: SyncListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isBrowserOnline(): boolean {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

/** Returns true when an error indicates missing network connectivity rather than a server response. */
export function isOfflineError(error: unknown): boolean {
  return !isBrowserOnline() || error instanceof TypeError;
}

export function updateOnlineStatus(isOnline: boolean): void {
  if (state.isOnline !== isOnline) {
    emit({ isOnline });
  }
}

export async function refreshPendingCount(): Promise<number> {
  const pending = await getActiveUserPendingMutations();
  emit({ pendingCount: pending.length });
  return pending.length;
}

function isRetryableServerStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

async function replaySingleMutation(mutation: QueuedMutation): Promise<void> {
  await request<unknown>(mutation.path, {
    method: mutation.method,
    ...(mutation.body !== undefined ? { body: JSON.stringify(mutation.body) } : {}),
  });
}

/**
 * Replays queued offline mutations in FIFO order.
 * Concurrent calls share the active sync promise to avoid duplicate requests.
 */
export async function flushOfflineQueue(): Promise<void> {
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    if (!isBrowserOnline()) {
      const pending = await getActiveUserPendingMutations();
      emit({ isOnline: false, pendingCount: pending.length });
      return;
    }

    const pending = await getActiveUserPendingMutations();
    if (pending.length === 0) {
      emit({ isOnline: true, pendingCount: 0, isSyncing: false });
      return;
    }

    emit({ isOnline: true, isSyncing: true, lastSyncError: null, pendingCount: pending.length });
    let syncedAny = false;

    for (const mutation of pending) {
      if (!isBrowserOnline()) {
        emit({ isOnline: false });
        break;
      }

      try {
        await replaySingleMutation(mutation);
        await removeMutation(mutation.id);
        syncedAny = true;
      } catch (error) {
        if (isOfflineError(error)) {
          emit({ isOnline: false });
          break;
        }

        if (error instanceof UnauthorizedError) {
          emit({
            lastSyncError:
              "Reconnectez-vous pour synchroniser vos modifications en attente.",
          });
          break;
        }

        if (error instanceof ApiError) {
          const nextAttempts = mutation.attempts + 1;
          if (isRetryableServerStatus(error.status) && nextAttempts < MAX_REPLAY_ATTEMPTS) {
            await updateMutation({
              ...mutation,
              attempts: nextAttempts,
              lastError: error.message,
            });
            emit({
              lastSyncError:
                "Synchronisation momentanément indisponible, nouvelle tentative automatique dès que possible.",
            });
            break;
          }

          // Permanent rejection (4xx validation/conflict or max retries reached):
          // drop this item so it cannot block subsequent queued actions.
          await removeMutation(mutation.id);
          emit({
            lastSyncError: mutation.label
              ? `Impossible de synchroniser « ${mutation.label} » : ${error.message}`
              : error.message,
          });
          continue;
        }

        emit({ lastSyncError: "Erreur lors de la synchronisation hors connexion." });
        break;
      }
    }

    const remaining = await getPendingMutations();
    emit({
      isSyncing: false,
      pendingCount: remaining.length,
      ...(syncedAny ? { lastSyncedAt: Date.now() } : {}),
    });
  })().finally(() => {
    syncInFlight = null;
  });

  return syncInFlight;
}

/**
 * Fetches JSON data from the API and updates the local IndexedDB snapshot.
 * When offline, returns the last cached snapshot if available.
 */
export async function fetchWithOfflineCache<T>(
  cacheKey: string,
  path: string,
  options: RequestInit = {},
): Promise<OfflineCacheResult<T>> {
  if (!isBrowserOnline()) {
    const cached = await getCachedData<T>(cacheKey);
    if (cached) {
      return { data: cached.value, fromCache: true, updatedAt: cached.updatedAt };
    }
  }

  try {
    const data = await request<T>(path, options);
    await setCachedData(cacheKey, data);
    return { data, fromCache: false, updatedAt: Date.now() };
  } catch (error) {
    if (isOfflineError(error)) {
      emit({ isOnline: false });
      const cached = await getCachedData<T>(cacheKey);
      if (cached) {
        return { data: cached.value, fromCache: true, updatedAt: cached.updatedAt };
      }
    }
    throw error;
  }
}

/**
 * Executes a mutation online or queues it in IndexedDB when offline
 * so it will be replayed automatically when connectivity returns.
 */
export async function mutateWithOfflineQueue<T = unknown>(
  path: string,
  options: {
    method: OfflineMutationMethod;
    body?: unknown;
    label?: string;
  },
): Promise<OfflineMutationResult<T>> {
  const queueInput = {
    path,
    method: options.method,
    ...(activeUserId ? { userId: activeUserId } : {}),
    ...(options.body !== undefined ? { body: options.body } : {}),
    ...(options.label ? { label: options.label } : {}),
  };

  if (!isBrowserOnline()) {
    const mutation = await enqueueMutation(queueInput);
    await refreshPendingCount();
    emit({ isOnline: false });
    return { queued: true, mutation };
  }

  try {
    const data = await request<T>(path, {
      method: options.method,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
    return { queued: false, data };
  } catch (error) {
    if (isOfflineError(error)) {
      const mutation = await enqueueMutation(queueInput);
      await refreshPendingCount();
      emit({ isOnline: false });
      return { queued: true, mutation };
    }
    throw error;
  }
}

/** Clears cached data and pending offline mutations (used on logout). */
export async function clearOfflineSession(): Promise<void> {
  activeUserId = null;
  await clearOfflineStore();
  emit({
    pendingCount: 0,
    isSyncing: false,
    lastSyncError: null,
    lastSyncedAt: null,
  });
}

