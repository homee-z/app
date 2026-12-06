"use client";
import { useContext, useMemo } from "react";
import { NotificationContext, type NotificationInput } from "@/components/context/NotificationProvider";

type Options = Omit<NotificationInput, "type" | "title">;

export function useNotification() {
    const context = useContext(NotificationContext);

    if (!context) {
        throw new Error("useNotification doit être utilisé à l'intérieur d'un NotificationProvider");
    }

    const { notify, dismiss } = context;

    return useMemo(
        () => ({
            notify,
            dismiss,
            success: (title: string, options?: Options) => notify({ type: "success", title, ...options }),
            error: (title: string, options?: Options) => notify({ type: "error", title, ...options }),
            warning: (title: string, options?: Options) => notify({ type: "warning", title, ...options }),
            info: (title: string, options?: Options) => notify({ type: "info", title, ...options }),
        }),
        [notify, dismiss],
    );
}