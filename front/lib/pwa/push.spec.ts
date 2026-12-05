import { describe, it, expect } from "@jest/globals";
import { isPushSupported, urlBase64ToUint8Array } from "@/lib/pwa/push";

describe("pwa push helper", () => {
  it("decodes URL-safe base64 VAPID keys into a Uint8Array", () => {
    const sampleBase64Url = "SGVsbG8td29ybGRfMQ";
    const bytes = urlBase64ToUint8Array(sampleBase64Url);

    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(Array.from(bytes)).toEqual(
      Array.from(Buffer.from("Hello-world_1", "utf8")),
    );
  });

  it("returns false in jsdom when PushManager/serviceWorker are missing", () => {
    expect(isPushSupported()).toBe(false);
  });
});

