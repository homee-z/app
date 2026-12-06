import { Skeleton } from "@/components/ui/loading/Skeleton";

const repeat = (count: number) => Array.from({ length: count }, (_, i) => i);

export function SkeletonText({ lines = 3 }: { lines?: number }) {
    return (
        <div className="flex flex-col gap-2.5">
            <Skeleton className="h-3.5 w-1/2" />
            {repeat(lines).map((i) => (
                <Skeleton key={i} className={`h-2.5 ${i === lines - 1 ? "w-2/3" : "w-full"}`} />
            ))}
        </div>
    );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
    return (
        <div className="divide-y divide-line rounded-2xl border border-line bg-white">
            {repeat(count).map((i) => (
                <div key={i} className="flex items-center gap-3 p-3.5">
                <Skeleton round className="size-6 shrink-0" />
                <div className="flex flex-1 flex-col gap-1.5">
                    <Skeleton className="h-2.5 w-28" />
                    <Skeleton className="h-2 w-16" />
                </div>
                <Skeleton className="size-3.5 shrink-0" />
                </div>
            ))}
        </div>
    );
}

export function SkeletonCard() {
    return (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4">
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-2.5 w-1/2" />
            <div className="mt-1 flex items-center gap-2">
                <Skeleton round className="size-4 shrink-0" />
                <Skeleton className="h-2.5 w-12" />
                <Skeleton round className="ml-auto h-3.5 w-20" />
            </div>
        </div>
    );
}

export function SkeletonRecipeCard() {
    return (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <div aria-hidden="true" className="skeleton aspect-4/3 w-full" />
            <div className="flex flex-col gap-2 p-3.5">
                <Skeleton className="h-2.5 w-3/4" />
                <Skeleton className="h-2 w-1/2" />
            </div>
        </div>
    );
}

export function SkeletonTable({ rows = 3 }: { rows?: number }) {
    return (
        <div className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-4">
            {repeat(rows).map((i) => (
                <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-4.5 shrink-0" />
                <Skeleton className="h-2.5 w-32" />
                <Skeleton className="ml-auto h-2.5 w-12" />
                </div>
            ))}
        </div>
    );
}

export function SkeletonStat() {
    return (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-2 w-full" />
        </div>
    );
}