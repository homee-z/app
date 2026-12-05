"use client";
import { useEffect, useId } from "react";

type ModalProps = {
    open: boolean;
    onClose: () => void;
    title: string;
    icon?: React.ReactNode;
    align?: "left" | "center";
    children: React.ReactNode;
};

export function Modal({ open, onClose, title, icon, align = "left", children }: ModalProps) {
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
            className={`flex w-full max-w-110 flex-col gap-4 rounded-3xl border border-sand-100 bg-white p-7 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.35)] ${
                centered ? "items-center text-center" : ""
            }`}
        >
            {icon}
            <h2 id={titleId} className="font-display text-[19px] font-extrabold leading-normal text-ink-900">
            {title}
            </h2>
            {children}
        </div>
        </div>
    );
}