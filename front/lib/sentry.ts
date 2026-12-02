import type { ErrorEvent, Log } from "@sentry/nextjs";

const SENSITIVE_KEYS = [
  "cookie",
  "authorization",
  "password",
  "token",
  "secret",
];

export function scrubSentryEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    if (event.request.headers) {
      delete event.request.headers.cookie;
      delete event.request.headers.authorization;
    }
    delete event.request.cookies;
    delete event.request.data;
  }
  return event;
}

export function scrubSentryLog(log: Log): Log {
  if (log.attributes) {
    for (const key of Object.keys(log.attributes)) {
      if (SENSITIVE_KEYS.some((s) => key.toLowerCase().includes(s))) {
        delete log.attributes[key];
      }
    }
  }
  return log;
}

export function getSentryTracesSampleRate(): number {
  const raw =
    process.env.SENTRY_TRACES_SAMPLE_RATE ??
    process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE;
  const parsed = Number(raw);
  if (raw !== undefined && raw !== "" && Number.isFinite(parsed)) {
    return parsed;
  }
  return process.env.NODE_ENV === "production" ? 0.2 : 0;
}

export function buildSentryInitOptions(rawDsn?: string) {
  const dsn = rawDsn?.trim() || undefined;
  return {
    dsn,
    enabled: Boolean(dsn),
    environment:
      process.env.SENTRY_ENVIRONMENT ||
      process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ||
      process.env.NODE_ENV ||
      "development",
    tracesSampleRate: getSentryTracesSampleRate(),
    sendDefaultPii: false,
    beforeSend: scrubSentryEvent,
    beforeSendLog: scrubSentryLog,
  };
}
