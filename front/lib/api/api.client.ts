import { ApiError, UnauthorizedError } from "@/lib/errors";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

let refreshing: Promise<boolean> | null = null;

// Un seul refresh à la fois : le back fait tourner le refresh token et coupe toutes les
// sessions s'il voit un ancien token réutilisé. Les appels simultanés (requêtes en 401,
// reconnexion du WebSocket) partagent donc la même promesse.
export function refreshSession(): Promise<boolean> {
  refreshing ??= fetch(`${BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "X-Requested-With": "XMLHttpRequest" },
    credentials: "include",
  })
    .then((res) => res.ok)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

const NO_REFRESH_ON_401_PATHS = [
  "auth/login",
  "auth/refresh",
  "auth/logout",
  "auth/2fa/authenticate",
  "auth/magic-link/verify",
  "auth/verify-email",
  "auth/reset-password",
];

function shouldSkipRefreshOn401(path: string): boolean {
  return NO_REFRESH_ON_401_PATHS.some((segment) => path.includes(segment));
}

export async function request<T>(
  path: string,
  options: RequestInit = {},
  isRetry = false,
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      "X-Requested-With": "XMLHttpRequest",
      ...options.headers,
    },
    credentials: "include",
  });

  if (res.status === 401) {
    if (!shouldSkipRefreshOn401(path) && !isRetry) {
      const refreshed = await refreshSession();
      if (refreshed) {
        return request<T>(path, options, true);
      }
    }
    const errBody = await res.json?.().catch(() => null);
    const errList = Array.isArray(errBody?.errors)
      ? (errBody.errors as string[])
      : undefined;
    const rawMessage =
      errList?.join(", ") ||
      (typeof errBody?.message === "string" ? errBody.message.trim() : "");
    const message =
      rawMessage && rawMessage.toLowerCase() !== "unauthorized"
        ? rawMessage
        : undefined;
    throw new UnauthorizedError(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  // Ne plante jamais, même si le corps est vide ou n'est pas du JSON
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const errors = Array.isArray(body?.errors) ? (body.errors as string[]) : undefined;
    const message =
      errors?.join(", ") ||
      (typeof body?.message === "string" && body.message) ||
      "Une erreur est survenue";
    throw new ApiError(res.status, message, errors);
  }

  return body?.data as T;
}
