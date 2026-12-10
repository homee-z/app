import type { PushSubscriptionPayload } from "@/lib/api/users.api";

export function isPushSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const SW_READY_TIMEOUT_MS = 10_000;
const PUSH_SUBSCRIBE_TIMEOUT_MS = 12_000;

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message: string,
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timerId = setTimeout(() => reject(new Error(message)), timeoutMs);
      }),
    ]);
  } finally {
    if (timerId !== undefined) clearTimeout(timerId);
  }
}

async function getReadyRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (existing?.active) {
    return existing;
  }

  const registration =
    existing ??
    (await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    }));

  if (registration.active) {
    return registration;
  }

  return withTimeout(
    navigator.serviceWorker.ready,
    SW_READY_TIMEOUT_MS,
    "Le service worker met trop de temps à démarrer. Rechargez la page puis réessayez.",
  );
}

export async function subscribeDeviceToPush(
  publicKey: string,
): Promise<PushSubscriptionPayload> {
  if (!isPushSupported()) {
    const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    throw new Error(
      isIos
        ? "Sur iPhone/iPad, installez d'abord l'app (« Sur l'écran d'accueil ») pour activer les notifications."
        : "Ce navigateur ne prend pas en charge les notifications push.",
    );
  }

  let permission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }

  if (permission !== "granted") {
    throw new Error(
      "Autorisation refusée : activez les notifications pour ce site dans les paramètres du navigateur.",
    );
  }

  const registration = await getReadyRegistration();
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await withTimeout(
      registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      }),
      PUSH_SUBSCRIBE_TIMEOUT_MS,
      "Impossible d'enregistrer l'abonnement push auprès du navigateur (délai dépassé).",
    );
  }

  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;

  if (!subscription.endpoint || !p256dh || !auth) {
    throw new Error("Abonnement push incomplet renvoyé par le navigateur.");
  }

  return {
    endpoint: subscription.endpoint,
    keys: { p256dh, auth },
  };
}

export async function unsubscribeDeviceFromPush(): Promise<string | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return null;

  const { endpoint } = subscription;
  await subscription.unsubscribe();
  return endpoint;
}

export async function hasDevicePushSubscription(): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== "granted") {
    return false;
  }
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  return Boolean(subscription);
}

export function getDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Cet appareil";
  const ua = navigator.userAgent;
  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /Chrome|CriOS/i.test(ua)
      ? "Chrome"
      : /Firefox|FxiOS/i.test(ua)
        ? "Firefox"
        : /Safari/i.test(ua)
          ? "Safari"
          : "Navigateur";

  const os = /iPhone|iPad|iPod/i.test(ua)
    ? "iOS"
    : /Android/i.test(ua)
      ? "Android"
      : /Mac OS X|Macintosh/i.test(ua)
        ? "macOS"
        : /Windows/i.test(ua)
          ? "Windows"
          : /Linux/i.test(ua)
            ? "Linux"
            : "";

  return os ? `${browser} sur ${os}` : browser;
}

export function getDevicePushHint(): string | null {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;

  if (/iPhone|iPad|iPod/i.test(ua)) {
    return "Sur iPhone/iPad, installez d'abord l'application (« Partager → Sur l'écran d'accueil ») puis activez les notifications.";
  }
  if (/Android/i.test(ua)) {
    return "Sur Android, vérifiez que les notifications du navigateur (ou de l'application installée) sont autorisées dans les paramètres de l'appareil.";
  }
  if (/Mac OS X|Macintosh/i.test(ua)) {
    return "Sur macOS, vérifiez que les bannières sont autorisées pour votre navigateur dans Réglages Système → Notifications (et que le mode Concentration est désactivé).";
  }
  if (/Windows/i.test(ua)) {
    return "Sur Windows, vérifiez que les notifications du navigateur sont autorisées dans Paramètres → Système → Notifications (hors mode Ne pas déranger).";
  }
  return null;
}

