import {
  buildSentryInitOptions,
  scrubSentryEvent,
  scrubSentryLog,
} from "./sentry";

describe("sentry config helpers", () => {
  it("disables Sentry when DSN is missing or blank", () => {
    expect(buildSentryInitOptions(undefined).enabled).toBe(false);
    expect(buildSentryInitOptions("   ").dsn).toBeUndefined();
    expect(buildSentryInitOptions("   ").enabled).toBe(false);
  });

  it("enables Sentry without default PII when DSN is provided", () => {
    const opts = buildSentryInitOptions("https://key@o0.ingest.sentry.io/1");
    expect(opts.enabled).toBe(true);
    expect(opts.dsn).toBe("https://key@o0.ingest.sentry.io/1");
    expect(opts.sendDefaultPii).toBe(false);
  });

  it("scrubs sensitive cookies, bodies, and auth headers before sending", () => {
    const event = scrubSentryEvent({
      type: undefined,
      request: {
        cookies: { access_token: "secret" },
        data: { password: "secret-password" },
        headers: {
          cookie: "access_token=secret",
          authorization: "Bearer secret",
          "user-agent": "jest",
        },
      },
    });

    expect(event.request?.cookies).toBeUndefined();
    expect(event.request?.data).toBeUndefined();
    expect(event.request?.headers?.cookie).toBeUndefined();
    expect(event.request?.headers?.authorization).toBeUndefined();
    expect(event.request?.headers?.["user-agent"]).toBe("jest");
  });

  it("scrubs sensitive attributes from structured logs before sending", () => {
    const log = scrubSentryLog({
      level: "error",
      message: "Auth failed",
      attributes: {
        accessToken: "jwt-secret",
        userPassword: "123",
        route: "/login",
      },
    });

    expect(log.attributes?.accessToken).toBeUndefined();
    expect(log.attributes?.userPassword).toBeUndefined();
    expect(log.attributes?.route).toBe("/login");
  });
});
