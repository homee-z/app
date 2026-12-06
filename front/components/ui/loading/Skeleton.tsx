type SkeletonProps = {
    className?: string;
    round?: boolean;
};

export function Skeleton({ className = "", round = false }: SkeletonProps) {
    return (
        <div
            aria-hidden="true"
            className={`skeleton ${round ? "rounded-full" : "rounded-md"} ${className}`}
        />
    );
}