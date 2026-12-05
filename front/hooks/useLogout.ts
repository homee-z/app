"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api/auth.api";
import { removePushSubscription } from "@/lib/api/users.api";
import { clearOfflineSession } from "@/lib/offline/offline-sync";
import { unsubscribeDeviceFromPush } from "@/lib/pwa/push";

/**
 * Déconnexion complète, même enchaînement que app/logout/page.tsx :
 * 1. désabonne l'appareil des notifications push (et le retire côté API)
 * 2. déconnecte la session côté API
 * 3. vide la session hors ligne
 * 4. redirige vers /login
 * Chaque étape peut échouer (réseau coupé…) sans bloquer les suivantes :
 * l'utilisateur doit toujours finir déconnecté sur cet appareil.
 */
export function useLogout() {
    const router = useRouter();

    return useCallback(async () => {
        try {
            const endpoint = await unsubscribeDeviceFromPush();
            if (endpoint) await removePushSubscription(endpoint);
        } catch {
            // Le nettoyage push est secondaire : on continue la déconnexion.
        }

        try {
            await authApi.logout();
        } catch {
            // Même si l'API ne répond pas, on nettoie et on redirige.
        } finally {
            await clearOfflineSession().catch(() => {});
            router.push("/login");
        }
    }, [router]);
}
