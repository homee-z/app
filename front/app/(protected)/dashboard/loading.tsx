import { DashboardSkeleton } from "@/components/features/dashboard/DashboardSkeleton";

export default function Loading() {
    return (
        <main className="mx-auto w-full max-w-7xl px-5 pb-12 pt-6 lg:px-10 lg:pb-16 lg:pt-10">
            <DashboardSkeleton />
        </main>
    );
}
