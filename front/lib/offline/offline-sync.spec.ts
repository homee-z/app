import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { ApiError } from "@/lib/errors";
import {
  clearOfflineSession,
  fetchWithOfflineCache,
  flushOfflineQueue,
  getSyncState,
  mutateWithOfflineQueue,
  updateOnlineStatus,
} from "@/lib/offline/offline-sync";
import { getPendingMutations } from "@/lib/offline/offline-db";

const fetchMock = jest.fn<typeof fetch>();

function setNavigatorOnline(online: boolean) {
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    value: online,
  });
  updateOnlineStatus(online);
}

beforeEach(async () => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
  setNavigatorOnline(true);
  await clearOfflineSession();
});

describe("offline-sync", () => {
  it("caches online reads and falls back to cached data when offline", async () => {
    fetchMock.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({ data: [{ id: "1", name: "Lait" }] }),
    } as unknown as Response);

    const onlineResult = await fetchWithOfflineCache<Array<{ id: string; name: string }>>(
      "groceries:list",
      "/groceries",
    );

    expect(onlineResult.fromCache).toBe(false);
    expect(onlineResult.data).toEqual([{ id: "1", name: "Lait" }]);

    setNavigatorOnline(false);

    const offlineResult = await fetchWithOfflineCache<Array<{ id: string; name: string }>>(
      "groceries:list",
      "/groceries",
    );

    expect(offlineResult.fromCache).toBe(true);
    expect(offlineResult.data).toEqual([{ id: "1", name: "Lait" }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("queues mutations while offline and replays them in FIFO order on reconnect", async () => {
    setNavigatorOnline(false);

    const first = await mutateWithOfflineQueue("/groceries/1/items", {
      method: "POST",
      body: { name: "Pain" },
      label: "Ajouter Pain",
    });
    const second = await mutateWithOfflineQueue("/groceries/1/items/2", {
      method: "PATCH",
      body: { checked: true },
      label: "Cocher Beurre",
    });

    expect(first.queued).toBe(true);
    expect(second.queued).toBe(true);
    expect(getSyncState().pendingCount).toBe(2);
    expect(fetchMock).not.toHaveBeenCalled();

    setNavigatorOnline(true);
    fetchMock
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ data: { id: "new" } }),
      } as unknown as Response)
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ data: { checked: true } }),
      } as unknown as Response);

    await flushOfflineQueue();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain("/groceries/1/items");
    expect(fetchMock.mock.calls[1][0]).toContain("/groceries/1/items/2");
    expect(getSyncState().pendingCount).toBe(0);
    expect(await getPendingMutations()).toHaveLength(0);
  });

  it("queues mutation when fetch fails with a network TypeError", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const res = await mutateWithOfflineQueue("/chores/42/complete", {
      method: "POST",
      label: "Valider corvée",
    });

    expect(res.queued).toBe(true);
    expect(getSyncState().pendingCount).toBe(1);
    expect(getSyncState().isOnline).toBe(false);
  });

  it("keeps queued items intact when replay hits UnauthorizedError (401)", async () => {
    setNavigatorOnline(false);
    await mutateWithOfflineQueue("/groceries/1/items", {
      method: "POST",
      body: { name: "Oeufs" },
    });

    setNavigatorOnline(true);
    fetchMock
      .mockResolvedValueOnce({ status: 401, ok: false } as unknown as Response)
      .mockResolvedValueOnce({ status: 401, ok: false } as unknown as Response);

    await flushOfflineQueue();

    expect(getSyncState().pendingCount).toBe(1);
    expect(getSyncState().lastSyncError).toContain("Reconnectez-vous");
  });

  it("drops permanently invalid 4xx mutations without blocking valid ones", async () => {
    setNavigatorOnline(false);
    await mutateWithOfflineQueue("/groceries/1/items", {
      method: "POST",
      body: { name: "" },
      label: "Article invalide",
    });
    await mutateWithOfflineQueue("/groceries/1/items", {
      method: "POST",
      body: { name: "Pommes" },
      label: "Ajouter Pommes",
    });

    setNavigatorOnline(true);
    fetchMock
      .mockResolvedValueOnce({
        status: 400,
        ok: false,
        json: async () => ({ message: "Nom requis" }),
      } as unknown as Response)
      .mockResolvedValueOnce({
        status: 201,
        ok: true,
        json: async () => ({ data: { id: "ok" } }),
      } as unknown as Response);

    await flushOfflineQueue();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getSyncState().pendingCount).toBe(0);
    expect(getSyncState().lastSyncError).toContain("Article invalide");
  });

  it("rethrows ApiError on online fetch without falling back unless offline", async () => {
    fetchMock.mockResolvedValueOnce({
      status: 403,
      ok: false,
      json: async () => ({ message: "Accès refusé" }),
    } as unknown as Response);

    await expect(
      fetchWithOfflineCache("groceries:list", "/groceries"),
    ).rejects.toBeInstanceOf(ApiError);
  });
});

