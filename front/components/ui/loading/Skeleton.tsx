type SkeletonProps = {
    className?: string;
    round?: boolean; // arrondi complet : avatar, pastille
};

export function Skeleton({ className = "", round = false }: SkeletonProps) {
    return (
        <div
            aria-hidden="true"
            className={`skeleton ${round ? "rounded-full" : "rounded-md"} ${className}`}
        />
    );
}