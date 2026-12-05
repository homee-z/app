"use client";

import { useEffect, type ReactNode } from "react";

type ResponsivePanelProps = {
    open: boolean;
    onClose: () => void;
    title: string; 
    headerAction?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
    className?: string;
};

export function ResponsivePanel({
    open,
    onClose,
    title,
    headerAction,
    footer,
    children,
    className = "ds-md:inset-x-0", 
}: ResponsivePanelProps) {
    // Bloque le défilement de la page, seulement quand le panneau est un bottom sheet
    useEffect(() => {
        if (!open) return;
        if (!window.matchMedia("(max-width: 767px)").matches) return; // sous ds-md (768px)
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previous;
        };
    }, [open]);

    if (!open) return null;

    return (
        <>
            {/* Fond sombre : mobile seulement */}
            <div
                className="fixed inset-0 z-40 bg-ink-900/40 ds-md:hidden"
                onClick={onClose}
                aria-hidden="true"
            />

            <div
                role="dialog"
                aria-label={title}
                className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-3xl bg-white shadow-xl
                    ds-md:absolute ds-md:bottom-auto ds-md:top-full ds-md:z-10 ds-md:mt-1.5 ds-md:max-h-none
                    ds-md:rounded-xl ds-md:border ds-md:border-sand-300 ds-md:p-1.5 ds-md:shadow-lg ${className}`}
            >
                <div
                    className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-sand-300 ds-md:hidden"
                    aria-hidden="true"
                />

                <div className="flex items-center justify-between px-5 pb-3 pt-4 ds-md:hidden">
                    <h2 className="text-lg font-bold text-ink-900">{title}</h2>
                    {headerAction}
                </div>

                <div className="flex-1 overflow-y-auto px-5 ds-md:px-0">{children}</div>

                {footer && (
                    <div className="shrink-0 px-5 pb-5 pt-3 ds-md:hidden">{footer}</div>
                )}
            </div>
        </>
    );
}