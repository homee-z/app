"use client";
import type { ReactNode } from "react";
import { CircleCheck, CircleX, Info, TriangleAlert, X } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

type NotificationToastProps = {
    type: ToastType;
    title: string;
    message?: string;
    action?: { label: string; onClick: () => void };
    onClose: () => void;
};

const STYLES: Record<ToastType, { circle: string; icon: ReactNode }> = {
    success: { circle: "bg-green-50 text-green-500", icon: <CircleCheck size={18} aria-hidden="true" /> },
    error: { circle: "bg-red-50 text-red-500", icon: <CircleX size={18} aria-hidden="true" /> },
    warning: { circle: "bg-amber-50 text-amber-500", icon: <TriangleAlert size={18} aria-hidden="true" /> },
    info: { circle: "bg-sand-100 text-ink-400", icon: <Info size={18} aria-hidden="true" /> },
};

export function NotificationToast({ type, title, message, action, onClose }: NotificationToastProps) {
    const { circle, icon } = STYLES[type];
    const urgent = type === "error" || type === "warning";

    return (
        <div
            role={urgent ? "alert" : "status"}
            className="pointer-events-auto flex items-start gap-3 rounded-[14px] border border-sand-300 bg-white p-3.5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.2)]"
        >
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${circle}`}>{icon}</span>
            <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink-900">{title}</p>
                {   message && 
                    <p className="mt-0.5 text-[13px] leading-snug text-ink-400">{message}</p>
                }
                {   action && 
                    (
                        <button
                            type="button"
                            onClick={() => {
                            action.onClick();
                            onClose();
                            }}
                            className="mt-1.5 cursor-pointer text-[13px] font-bold text-orange-500 hover:text-orange-600"
                        >
                            {action.label}
                        </button>
                    )
                }
            </div>
            <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="shrink-0 cursor-pointer text-ink-300 hover:text-ink-900"
            >
                <X size={16} aria-hidden="true" />
            </button>
        </div>
    );
}