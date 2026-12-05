// components/ui/Loader.tsx
import { Spinner } from "@/components/ui/loading/Spinner";

type LoaderProps = {
    label?: string;
    size?: 16 | 24 | 40;
    className?: string;
};

export function Loader({ label = "Chargement…", size = 24, className = "justify-center py-12" }: LoaderProps) {
    return (
        <div role="status" className={`flex items-center gap-2 text-ink-faint ${className}`}>
        <Spinner size={size} />
        <span className="text-[13px]">{label}</span>
        </div>
    );
}