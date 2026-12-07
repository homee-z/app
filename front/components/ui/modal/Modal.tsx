"use client";
import { useEffect, useId } from "react";

type ModalProps = {
    open: boolean;
    onClose: () => void;
    title: string;
    icon?: React.ReactNode;
    align?: "left" | "center";
    size?: "md" | "lg";
    // Pied de fenêtre toujours visible : le contenu défile au-dessus.
    footer?: React.ReactNode;
    children: React.ReactNode;
};

export function Modal({ open, onClose, title, icon, align = "left", size = "md", footer, children }: ModalProps) {
    const titleId = useId();

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    if (!open) return null;

    const centered = align === "center";

    return (
        <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        onClick={onClose}
        >
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onClick={(e) => e.stopPropagation()}
            className={`flex w-full flex-col gap-4 rounded-3xl border border-line-soft bg-white p-7 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.35)] ${
                size === "lg" ? "max-w-120" : "max-w-110"
            } ${footer ? "max-h-[92dvh] pb-0" : ""} ${centered ? "items-center text-center" : ""}`}
        >
            {icon}
            <h2 id={titleId} className="font-display text-[19px] font-extrabold leading-normal text-ink">
            {title}
            </h2>
            {footer ? (
                <>
                    <div className="-mx-7 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-7 pb-1">{children}</div>
                    <div className="-mx-7 flex items-center gap-2.5 border-t border-line-soft px-7 py-4">{footer}</div>
                </>
            ) : (
                children
            )}
        </div>
        </div>
    );
}