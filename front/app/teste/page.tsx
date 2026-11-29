// app/test-skeleton/page.tsx (temporaire)
import { Skeleton } from "@/components/ui/Skeleton";

function Ligne({ w1 = "w-40", w2 = "w-24" }: { w1?: string; w2?: string }) {
    return (
        <div className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-full" />
        <div className="flex flex-col gap-1.5">
            <Skeleton className={`h-3 rounded-md ${w1}`} />
            <Skeleton className={`h-2.5 rounded-md ${w2}`} />
        </div>
        </div>
    );
    }

    export default function Page() {
    return (
        <div className="flex flex-col gap-8 p-6">
        {/* Cas 1 : une ligne avec avatar */}
        <div role="status" aria-label="Test 1">
            <Ligne />
        </div>

        {/* Cas 2 : une carte avec une liste */}
        <div role="status" aria-label="Test 2" className="flex max-w-xs flex-col gap-4 rounded-[20px] bg-white p-5">
            <Skeleton className="h-4 w-32 rounded-md" />
            <Ligne />
            <Ligne w1="w-32" w2="w-20" />
            <Ligne w1="w-36" w2="w-28" />
        </div>

        {/* Cas 3 : les colonnes du kanban, une seule colonne en mobile */}
        <div role="status" aria-label="Test 3" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {[0, 1, 2].map((col) => (
            <div key={col} className="flex flex-col gap-3">
                <Skeleton className="h-5 w-24 rounded-md" />
                <Skeleton className="h-20 w-full rounded-[14px]" />
                <Skeleton className="h-20 w-full rounded-[14px]" />
            </div>
            ))}
        </div>
        </div>
    );
}