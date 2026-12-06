"use client";

import { useEffect, useRef } from "react";

type SSEHandlers = Record<string, (data: unknown) => void>;

type UseSSEOptions = {
    enabled?: boolean;
    onReconnect?: () => void;
};

export function useSSE(path: string, handlers: SSEHandlers, { enabled = true, onReconnect }: UseSSEOptions = {}) {
    const handlersRef = useRef(handlers);
    const onReconnectRef = useRef(onReconnect);

    useEffect(() => {
        handlersRef.current = handlers;
        onReconnectRef.current = onReconnect;
    });

    useEffect(() => {
        if (!enabled) return;

        const source = new EventSource(`${process.env.NEXT_PUBLIC_API_URL}${path}`, { withCredentials: true });
        let lostConnection = false;

        const listeners = Object.keys(handlersRef.current).map((type) => {
            const listener = (event: MessageEvent<string>) => {
                try {
                    handlersRef.current[type]?.(JSON.parse(event.data));
                } catch {}
            };
            source.addEventListener(type, listener);
            return [type, listener] as const;
        });

        const handleError = () => {
            lostConnection = true;
        };

        const handleOpen = () => {
            if (!lostConnection) return;
            lostConnection = false;
            onReconnectRef.current?.();
        };

        source.addEventListener("error", handleError);
        source.addEventListener("open", handleOpen);

        return () => {
            listeners.forEach(([type, listener]) => source.removeEventListener(type, listener));
            source.removeEventListener("error", handleError);
            source.removeEventListener("open", handleOpen);
            source.close();
        };
    }, [path, enabled]);
}
