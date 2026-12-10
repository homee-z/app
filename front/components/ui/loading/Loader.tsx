import { BrandLoader, type LoaderFeature } from "@/components/ui/loading/BrandLoader";
import { Spinner } from "@/components/ui/loading/Spinner";

type LoaderProps = {
    label?: string;
    feature?: LoaderFeature;
    size?: 16 | 24 | 40;
    className?: string;
};

export function Loader({ label = "Chargement…", feature, size = 24, className = "" }: LoaderProps) {
    if (size === 16) {
        return (
            <div role="status" className={`flex items-center gap-2 text-ink-faint ${className}`}>
                <Spinner size={size} />
                <span className="text-[13px]">{label}</span>
            </div>
        );
    }

    return <BrandLoader label={label} feature={feature} className={className} />;
}
