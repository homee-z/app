import * as Sentry from "@sentry/nextjs";
import { buildSentryInitOptions } from "./lib/sentry";

Sentry.init({
  ...buildSentryInitOptions(
    process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN,
  ),
  integrations: [
    Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
  ],
});
