const DB_NAME = "homeez-offline";
const DB_VERSION = 1;
const CACHE_STORE = "cache";
const QUEUE_STORE = "queue";

export type OfflineMutationMethod = "POST" | "PUT" | "PATCH" | "DELETE";

export interface CachedEntry<T = unknown> {
  key: string;
  value: T;
  updatedAt: number;
}

export interface QueuedMutation {
  id: string;
  userId?: string;
  path: string;
  method: OfflineMutationMethod;
  body?: unknown;
  label?: string;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

// In-memory fallback used during SSR, tests without IndexedDB, or restricted private browsing.
const memoryCache = new Map<string, CachedEntry>();
const memoryQueue = new Map<string, QueuedMutation>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        db.createObjectStore(CACHE_STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: "id" });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Impossible d'ouvrir IndexedDB."));
  });
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = run(store);

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Erreur IndexedDB."));
      tx.onabort = () => reject(tx.error ?? new Error("Transaction IndexedDB annulée."));
    });
  } finally {
    db.close();
  }
}

function generateMutationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mut-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Reads a cached snapshot by key from IndexedDB (or memory fallback). */
export async function getCachedData<T>(key: string): Promise<CachedEntry<T> | null> {
  if (!hasIndexedDb()) {
    return (memoryCache.get(key) as CachedEntry<T> | undefined) ?? null;
  }

  try {
    const entry = await withStore<CachedEntry<T> | undefined>(
      CACHE_STORE,
      "readonly",
      (store) => store.get(key),
    );
    return entry ?? null;
  } catch {
    return (memoryCache.get(key) as CachedEntry<T> | undefined) ?? null;
  }
}

/** Saves a cached snapshot by key in IndexedDB (or memory fallback). */
export async function setCachedData<T>(key: string, value: T): Promise<void> {
  const entry: CachedEntry<T> = {
    key,
    value,
    updatedAt: Date.now(),
  };

  if (!hasIndexedDb()) {
    memoryCache.set(key, entry);
    return;
  }

  try {
    await withStore(CACHE_STORE, "readwrite", (store) => store.put(entry));
  } catch {
    memoryCache.set(key, entry);
  }
}

/** Removes a single cached snapshot by key. */
export async function removeCachedData(key: string): Promise<void> {
  memoryCache.delete(key);
  if (!hasIndexedDb()) return;

  try {
    await withStore(CACHE_STORE, "readwrite", (store) => store.delete(key));
  } catch {
    // Ignore storage errors on cleanup
  }
}

/** Appends a mutation to the offline replay queue in FIFO order. */
export async function enqueueMutation(
  input: Omit<QueuedMutation, "id" | "createdAt" | "attempts">,
): Promise<QueuedMutation> {
  const mutation: QueuedMutation = {
    ...input,
    id: generateMutationId(),
    createdAt: Date.now(),
    attempts: 0,
  };

  if (!hasIndexedDb()) {
    memoryQueue.set(mutation.id, mutation);
    return mutation;
  }

  try {
    await withStore(QUEUE_STORE, "readwrite", (store) => store.put(mutation));
  } catch {
    memoryQueue.set(mutation.id, mutation);
  }
  return mutation;
}

/** Returns all pending mutations sorted oldest-first (FIFO). */
export async function getPendingMutations(): Promise<QueuedMutation[]> {
  if (!hasIndexedDb()) {
    return Array.from(memoryQueue.values()).sort((a, b) => a.createdAt - b.createdAt);
  }

  try {
    const items = await withStore<QueuedMutation[]>(
      QUEUE_STORE,
      "readonly",
      (store) => store.getAll(),
    );
    return items.sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    return Array.from(memoryQueue.values()).sort((a, b) => a.createdAt - b.createdAt);
  }
}

/** Updates an existing queued mutation (e.g., retry count or lastError). */
export async function updateMutation(mutation: QueuedMutation): Promise<void> {
  if (!hasIndexedDb()) {
    if (memoryQueue.has(mutation.id)) {
      memoryQueue.set(mutation.id, mutation);
    }
    return;
  }

  try {
    await withStore(QUEUE_STORE, "readwrite", (store) => store.put(mutation));
  } catch {
    memoryQueue.set(mutation.id, mutation);
  }
}

/** Removes a mutation from the offline queue after successful sync or permanent rejection. */
export async function removeMutation(id: string): Promise<void> {
  memoryQueue.delete(id);
  if (!hasIndexedDb()) return;

  try {
    await withStore(QUEUE_STORE, "readwrite", (store) => store.delete(id));
  } catch {
    // Ignore storage errors on cleanup
  }
}

/** Clears all cached data and queued mutations (must be called on logout). */
export async function clearOfflineStore(): Promise<void> {
  memoryCache.clear();
  memoryQueue.clear();
  if (!hasIndexedDb()) return;

  try {
    await withStore(CACHE_STORE, "readwrite", (store) => store.clear());
    await withStore(QUEUE_STORE, "readwrite", (store) => store.clear());
  } catch {
    // Ignore storage errors on logout cleanup
  }
}

