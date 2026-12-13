import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { refreshSession, request } from "@/lib/api/api.client";

const fetchMock = jest.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset(); // efface les anciennes requetes et reponses
  global.fetch = fetchMock;
});

describe("request", () => {
  it("it should sendback json.data when the response is an 200", async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ data: { id: 1 } }),
    } as unknown as Response);

    const result = await request<{ id: number }>("/chores");

    expect(result).toEqual({ id: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it(" it should sendback undefined when the response is an 204", async () => {
    fetchMock.mockResolvedValue({
      status: 204,
      ok: true,
    } as unknown as Response);

    const result = await request<void>("/dashboard");

    expect(result).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("it should refresh the access_token after an 401", async () => {
    fetchMock
      .mockResolvedValueOnce({
        status: 401,
        ok: false,
      } as unknown as Response)
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
      } as unknown as Response)
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          data: {
            id: 1,
          },
        }),
      } as unknown as Response);

    const result = await request<{ id: number }>("/chores");

    expect(result).toEqual({ id: 1 });
    expect(fetchMock.mock.calls[1][0]).toContain("/auth/refresh");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("lance une ApiError avec le statut et le message du back", async () => {
  fetchMock.mockResolvedValueOnce({
    status: 403,
    ok: false,
    json: async () => ({ message: "Compte verrouillé" }),
  } as unknown as Response);

  await expect(request("/auth/login")).rejects.toMatchObject({
    status: 403,
    message: "Compte verrouillé",
  });
});

  it("préserve le message métier du back sur une erreur 401 au login", async () => {
    fetchMock.mockResolvedValueOnce({
      status: 401,
      ok: false,
      json: async () => ({ message: "Identifiants incorrects" }),
    } as unknown as Response);

    await expect(request("/auth/login")).rejects.toMatchObject({
      name: "UnauthorizedError",
      message: "Identifiants incorrects",
    });
  });
});

describe("refreshSession", () => {
  it("shares a single refresh call between concurrent callers", async () => {
    let resolve: (res: Response) => void = () => undefined;
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));

    const first = refreshSession();
    const second = refreshSession();
    resolve({ ok: true } as Response);

    await expect(Promise.all([first, second])).resolves.toEqual([true, true]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValue({ ok: false } as Response);
    await expect(refreshSession()).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
