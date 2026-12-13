"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api/auth.api";
import { removePushSubscription } from "@/lib/api/users.api";
import { clearOfflineSession } from "@/lib/offline/offline-sync";
import { unsubscribeDeviceFromPush } from "@/lib/pwa/push";

export function useLogout() {
    const router = useRouter();

    return useCallback(async () => {
        try {
            const endpoint = await unsubscribeDeviceFromPush();
            if (endpoint) await removePushSubscription(endpoint);
        } catch {}

        try {
            await authApi.logout();
        } catch {} finally {
            await clearOfflineSession().catch(() => {});
            router.replace("/login");
            router.refresh();
        }
    }, [router]);
}
