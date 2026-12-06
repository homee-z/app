import * as Sentry from '@sentry/nestjs';

const dsn = process.env.SENTRY_DSN?.trim() || undefined;
const parsedSampleRate = Number(process.env.SENTRY_TRACES_SAMPLE_RATE);
const tracesSampleRate = Number.isFinite(parsedSampleRate)
  ? parsedSampleRate
  : process.env.NODE_ENV === 'production'
    ? 0.2
    : 0;

const SENSITIVE_KEYS = ['cookie', 'authorization', 'password', 'token', 'secret'];

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  environment:
    process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development',
  tracesSampleRate,
  integrations: [
    Sentry.consoleLoggingIntegration({ levels: ['warn', 'error'] }),
  ],
  beforeSend(event) {
    if (event.request) {
      if (event.request.headers) {
        delete event.request.headers.cookie;
        delete event.request.headers.authorization;
      }
      delete event.request.cookies;
      delete event.request.data;
    }
    return event;
  },
  beforeSendLog(log) {
    if (log.attributes) {
      for (const key of Object.keys(log.attributes)) {
        if (SENSITIVE_KEYS.some((s) => key.toLowerCase().includes(s))) {
          delete log.attributes[key];
        }
      }
    }
    return log;
  },
});
