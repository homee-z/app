import { Skeleton } from "@/components/ui/loading/Skeleton";
import { SkeletonCard } from "@/components/ui/loading/SkeletonPresets";

export default function Loading() {
  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-4 pb-16 pt-7 sm:px-10 sm:pt-10">
        <Skeleton className="h-7 w-40" />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}
