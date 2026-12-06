import type { ReactNode } from "react";
import type { HouseholdRole } from "@/types/household-types";

type Tone = "brand" | "neutral" | "danger" | "success";

type EmptyStateProps = {
    title: string;
    message?: string;
    icon?: ReactNode;
    tone?: Tone;
    action?: ReactNode;
    compact?: boolean;
    role?: HouseholdRole;
    className?: string;
};

const TONES: Record<Tone, string> = {
    brand: "bg-brand-pale text-brand",
    neutral: "bg-line-soft text-ink-soft",
    danger: "bg-danger-tint text-danger",
    success: "bg-success-tint text-success-dark",
};

export function EmptyState({
    title,
    message,
    icon,
    tone = "brand",
    action,
    compact = false,
    role,
    className = "",
}: EmptyStateProps) {
    const shownAction = role !== "guest" ? action : null;

    if (compact) {
        return (
            <div className={`flex items-center gap-3 rounded-2xl bg-surface p-3.5 ${className}`}>
                {icon && (
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink-soft">
                        {icon}
                    </span>
                )}
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{title}</p>
                    {message && <p className="text-xs text-ink-faint">{message}</p>}
                </div>
                {shownAction}
            </div>
        );
    }

    return (
        <div className={`flex flex-col items-center gap-2 px-6 py-12 text-center ${className}`}>
            {icon && (
                <span className={`mb-2 flex size-14 items-center justify-center rounded-full ${TONES[tone]}`}>
                    {icon}
                </span>
            )}
            <h2 className="font-display text-[17px] font-extrabold text-ink">{title}</h2>
            {message && 
                <p className="max-w-xs text-sm text-ink-soft">{message}</p>
            }
            {shownAction && 
                <div className="mt-3">{shownAction}</div>
        }
        </div>
    );
}