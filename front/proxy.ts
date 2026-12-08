import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/budget",
  "/chat",
  "/corvees",
  "/courses",
  "/dashboard",
  "/parametres",
  "/rappels",
  "/recettes",
  "/foyer",
];

const GUEST_ONLY_PATHS = ["/login", "/register", "/welcome"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

type RefreshResult = {
  setCookies: string[];
  accessToken: string | null;
  refreshToken: string | null;
};

const inflightRefreshes = new Map<string, Promise<RefreshResult | null>>();

function extractCookieValue(setCookies: string[], name: string): string | null {
  const prefix = `${name}=`;
  const match = setCookies.find((cookie) => cookie.startsWith(prefix));
  if (!match) return null;
  return match.split(";")[0].slice(prefix.length);
}

function upsertCookiesInHeader(
  existing: string | null,
  updates: Record<string, string | null>,
): string {
  const pairs = (existing ?? "")
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((part) => {
      const eqIndex = part.indexOf("=");
      if (eqIndex === -1) return true;
      const key = part.slice(0, eqIndex).trim();
      return !(key in updates);
    });

  for (const [key, value] of Object.entries(updates)) {
    if (value !== null) {
      pairs.push(`${key}=${value}`);
    }
  }

  return pairs.join("; ");
}

function tryRefreshTokens(
  request: NextRequest,
  refreshToken: string,
): Promise<RefreshResult | null> {
  const existing = inflightRefreshes.get(refreshToken);
  if (existing) return existing;

  const promise = (async (): Promise<RefreshResult | null> => {
    try {
      const refreshHeaders: Record<string, string> = {
        cookie: `refresh_token=${refreshToken}`,
        "x-requested-with": "XMLHttpRequest",
      };
      const userAgent = request.headers.get("user-agent");
      if (userAgent) {
        refreshHeaders["user-agent"] = userAgent;
      }
      const forwardedFor = request.headers.get("x-forwarded-for");
      if (forwardedFor) {
        refreshHeaders["x-forwarded-for"] = forwardedFor;
      }

      const res = await fetch(`${process.env.API_URL}/auth/refresh`, {
        method: "POST",
        headers: refreshHeaders,
      });
      if (!res.ok) return null;

      const setCookies = res.headers.getSetCookie();
      return {
        setCookies,
        accessToken: extractCookieValue(setCookies, "access_token"),
        refreshToken: extractCookieValue(setCookies, "refresh_token"),
      };
    } catch {
      return null;
    }
  })().finally(() => {
    inflightRefreshes.delete(refreshToken);
  });

  inflightRefreshes.set(refreshToken, promise);
  return promise;
}

async function isAccessTokenValid(accessToken: string): Promise<boolean> {
  try {
    const res = await fetch(`${process.env.API_URL}/auth/me`, {
      headers: { cookie: `access_token=${accessToken}` },
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

function getOrigin(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function buildCsp(nonce: string): string {
  const isProd = process.env.NODE_ENV === "production";
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3001";
  const plausibleEnabled = Boolean(process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN);
  const sentryOrigin = getOrigin(process.env.NEXT_PUBLIC_SENTRY_DSN);

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isProd ? "" : " 'unsafe-eval'"}${plausibleEnabled ? " https://plausible.io" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https: ${apiUrl}`,
    "font-src 'self' data:",
    `connect-src 'self' ${apiUrl} ${wsUrl}${plausibleEnabled ? " https://plausible.io" : ""}${sentryOrigin ? ` ${sentryOrigin}` : ""}`,
    "worker-src 'self'",
    "manifest-src 'self'",
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const cspHeader = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const withCsp = (res: NextResponse) => {
    res.headers.set("Content-Security-Policy", cspHeader);
    return res;
  };

  const accessToken = request.cookies.get("access_token")?.value;
  const refreshToken = request.cookies.get("refresh_token")?.value;

  if (isGuestOnlyPath(request.nextUrl.pathname)) {
    if (accessToken && (await isAccessTokenValid(accessToken))) {
      return withCsp(
        NextResponse.redirect(new URL("/dashboard", request.url)),
      );
    }
    if (refreshToken) {
      const refreshResult = await tryRefreshTokens(request, refreshToken);
      if (refreshResult) {
        const redirectRes = NextResponse.redirect(
          new URL("/dashboard", request.url),
        );
        for (const cookie of refreshResult.setCookies) {
          redirectRes.headers.append("set-cookie", cookie);
        }
        return withCsp(redirectRes);
      }
    }
    return withCsp(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  if (!isProtectedPath(request.nextUrl.pathname)) {
    return withCsp(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  const urlLogin = new URL("/login", request.url);

  if (accessToken && (await isAccessTokenValid(accessToken))) {
    return withCsp(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  if (!refreshToken) {
    return withCsp(NextResponse.redirect(urlLogin));
  }

  // Refresh seul : on tente de renouveler la session
  const refreshResult = await tryRefreshTokens(request, refreshToken);
  if (!refreshResult || !refreshResult.accessToken) {
    return withCsp(NextResponse.redirect(urlLogin));
  }

  requestHeaders.set(
    "cookie",
    upsertCookiesInHeader(requestHeaders.get("cookie"), {
      access_token: refreshResult.accessToken,
      ...(refreshResult.refreshToken
        ? { refresh_token: refreshResult.refreshToken }
        : {}),
    }),
  );

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  // cookie pour le navigateur
  for (const cookie of refreshResult.setCookies) {
    response.headers.append("set-cookie", cookie);
  }

  return withCsp(response);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|apple-touch-icon\\.png|icons/|screenshots/).*)",
  ],
};
