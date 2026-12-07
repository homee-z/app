"use client";

import { useEffect, useRef, useState } from "react";
import { connectRealtime, type RealtimeHandlers, type RealtimeStatus } from "@/lib/realtime";

type UseRealtimeOptions = {
    enabled?: boolean;
    onReconnect?: () => void;
};

// Même principe que useSSE, avec un WebSocket : on passe le namespace (ex. "/messages"),
// le foyer, et un handler par événement serveur (ex. { newMessage, error }).
// Les événements écoutés sont fixés à la connexion : garder les mêmes clés d'un rendu à l'autre.
export function useRealtime(
    namespace: string,
    householdId: string,
    handlers: RealtimeHandlers,
    { enabled = true, onReconnect }: UseRealtimeOptions = {},
): { status: RealtimeStatus } {
    const [status, setStatus] = useState<RealtimeStatus>("connecting");
    const handlersRef = useRef(handlers);
    const onReconnectRef = useRef(onReconnect);

    useEffect(() => {
        handlersRef.current = handlers;
        onReconnectRef.current = onReconnect;
    });

    useEffect(() => {
        if (!enabled) return;

        return connectRealtime({
            url: `${process.env.NEXT_PUBLIC_API_URL}${namespace}`,
            householdId,
            events: Object.keys(handlersRef.current),
            onEvent: (type, data) => handlersRef.current[type]?.(data),
            onStatus: setStatus,
            onReconnect: () => onReconnectRef.current?.(),
        });
    }, [namespace, householdId, enabled]);

    return { status: enabled ? status : "disconnected" };
}
