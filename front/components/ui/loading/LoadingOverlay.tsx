// components/ui/LoadingOverlay.tsx
import { Spinner } from "@/components/ui/loading/Spinner";

type LoadingOverlayProps = {
    loading: boolean;
    label?: string;
    className?: string;
    children: React.ReactNode;
};

export function LoadingOverlay({ loading, label = "Chargement…", className = "", children }: LoadingOverlayProps) {
    return (
        <div className={`relative ${className}`} aria-busy={loading}>
        {children}
        {loading && (
            <div
            role="status"
            className="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-white/[0.72]"
            >
            <Spinner size={24} />
            <span className="sr-only">{label}</span>
            </div>
        )}
        </div>
    );
}