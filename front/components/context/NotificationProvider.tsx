"use client";
import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NotificationToast, type ToastType } from "@/components/ui/notification/NotificationToast";

export type NotificationInput = {
    type: ToastType;
    title: string;
    message?: string;
    action?: { label: string; onClick: () => void };
};

type Notification = NotificationInput & { id: number };

type NotificationContextValue = {
    notify: (input: NotificationInput) => number;
    dismiss: (id: number) => void;
};

export const NotificationContext = createContext<NotificationContextValue | null>(null);

const MAX_VISIBLE = 3;
const AUTO_DISMISS_MS = 4000;
const AUTO_DISMISS_TYPES: ToastType[] = ["success", "info"];

export function NotificationProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<Notification[]>([]);
    const nextId = useRef(1);
    const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

    const dismiss = useCallback((id: number) => {
        const timer = timers.current.get(id);
        if (timer) {
            clearTimeout(timer);
            timers.current.delete(id);
        }
        setItems((current) => current.filter((n) => n.id !== id));
    }, []);

    const notify = useCallback(
        (input: NotificationInput) => {
            const id = nextId.current++;
            setItems((current) => [...current, { ...input, id }].slice(-MAX_VISIBLE));
            if (AUTO_DISMISS_TYPES.includes(input.type)) {
                timers.current.set(id, setTimeout(() => dismiss(id), AUTO_DISMISS_MS));
            }
            return id;
        },
        [dismiss],
    );

    useEffect(() => {
        const pending = timers.current;
        return () => pending.forEach((timer) => clearTimeout(timer));
    }, []);

    const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);

    return (
        <NotificationContext.Provider value={value}>
        {children}
        <div
            role="region"
            aria-label="Notifications"
            className="pointer-events-none fixed inset-x-3 top-3 z-60 flex flex-col gap-2.5 ds-md:inset-x-auto ds-md:top-auto ds-md:right-6 ds-md:bottom-6 ds-md:w-90"
        >
            {items.map((n) => (
            <NotificationToast
                key={n.id}
                type={n.type}
                title={n.title}
                message={n.message}
                action={n.action}
                onClose={() => dismiss(n.id)}
            />
            ))}
        </div>
        </NotificationContext.Provider>
    );
}