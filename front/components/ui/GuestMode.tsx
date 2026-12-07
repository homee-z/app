import { Lock } from "lucide-react";

type GuestBannerProps = {
    className?: string;
};

export function GuestBanner({ className = "" }: GuestBannerProps) {
    return (
        <div role="note" className={`flex items-center gap-3 rounded-[14px] bg-skeleton px-4 py-3 ${className}`}>
            <Lock size={18} className="shrink-0 text-ink-muted" aria-hidden />
            <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-[13.5px] font-bold text-ink-strong">Mode invité</p>
                <p className="text-[13px] text-ink-muted">
                    Vous consultez le foyer en lecture seule. Seuls les membres peuvent ajouter ou modifier.
                </p>
            </div>
        </div>
    );
}

export function GuestBadge() {
    return (
        <span className="flex items-center gap-1.5 rounded-full bg-skeleton px-2.5 py-1.25 text-xs font-bold text-ink-muted">
            <Lock size={12} aria-hidden />
            Mode invité
        </span>
    );
}
