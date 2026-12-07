"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRole } from "@/hooks/useRole";

// Renvoie un invité vers le tableau de bord : la page est réservée aux membres du foyer.
export function MembersOnly({ children }: { children: React.ReactNode }) {
    const { isGuest } = useRole();
    const router = useRouter();

    useEffect(() => {
        if (isGuest) router.replace("/dashboard");
    }, [isGuest, router]);

    if (isGuest) return null;
    return children;
}
