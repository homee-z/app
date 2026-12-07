import { Skeleton } from "@/components/ui/loading/Skeleton";

const MONTH_ROWS = [
    [1, 2, 1, 1, 0, 1, 2],
    [0, 1, 1, 0, 0, 2, 0],
    [1, 2, 1, 1, 0, 1, 2],
    [0, 1, 1, 0, 0, 2, 0],
    [1, 2, 1, 1, 0, 1, 2],
];
const CHIP_WIDTHS = ["w-[77px]", "w-[60px]"];
const ROW_WIDTHS = ["w-[227px]", "w-[185px]", "w-[204px]", "w-[165px]"];
const MOBILE_ROW_WIDTHS = ["w-[200px]", "w-[160px]", "w-[218px]", "w-[146px]", "w-[181px]"];
const DAYS = Array.from({ length: 7 }, (_, index) => index);

function HeaderSkeleton() {
    return (
        <div className="mb-4 flex flex-col gap-2 lg:mb-6 lg:gap-2.5">
            <Skeleton className="h-4.5 w-50 lg:h-5.5 lg:w-75" />
            <Skeleton className="h-2.5 w-37.5 lg:h-3 lg:w-55" />
        </div>
    );
}

function Segment({ className }: { className: string }) {
    return (
        <div className={`flex gap-1 rounded-xl bg-segment p-1 ${className}`}>
            <div className="h-10 flex-1 rounded-[9px] bg-white lg:h-8.5 lg:w-27.5 lg:flex-none" />
            <div className="h-10 flex-1 lg:h-8.5 lg:w-24 lg:flex-none" />
            <div className="h-10 flex-1 lg:h-8.5 lg:w-24 lg:flex-none" />
        </div>
    );
}

function DesktopCalendar() {
    return (
        <div className="hidden flex-col gap-4 rounded-[20px] border border-line bg-white px-6 pb-6 pt-5 lg:flex">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Skeleton className="size-8 rounded-lg" />
                    <Skeleton className="size-8 rounded-lg" />
                    <Skeleton className="h-4 w-40" />
                </div>
                <Segment className="" />
            </div>
            <div className="flex items-center gap-2.5 border-b border-line-soft pb-4">
                <div className="flex h-9 items-center gap-2 rounded-full border border-line pl-1.5 pr-3.5">
                    <div className="flex">
                        {[0, 1, 2].map((index) => (
                            <Skeleton key={index} round className="-mr-2 size-6 border-2 border-white last:mr-0" />
                        ))}
                    </div>
                    <Skeleton className="h-2.5 w-20" />
                </div>
                <Skeleton className="h-5.5 w-19.5" />
                <Skeleton className="h-5.5 w-18.5" />
                <Skeleton className="h-5.5 w-18" />
            </div>
            <div className="grid grid-cols-7 gap-1.5">
                {DAYS.map((day) => (
                    <div key={day} className="px-2 pb-1">
                        <Skeleton className="h-2.5 w-7" />
                    </div>
                ))}
                {MONTH_ROWS.flatMap((row, rowIndex) =>
                    row.map((chips, day) => (
                        <div key={`${rowIndex}-${day}`} className="flex min-h-23 flex-col gap-1.5 rounded-[10px] bg-surface p-2">
                            <Skeleton className="h-2.5 w-4.5" />
                            {CHIP_WIDTHS.slice(0, chips).map((width) => (
                                <Skeleton key={width} className={`h-4 max-w-full ${width}`} />
                            ))}
                        </div>
                    )),
                )}
            </div>
        </div>
    );
}

function PanelSkeleton({ rows }: { rows: number }) {
    return (
        <div className="flex flex-col gap-4 rounded-[20px] border border-line bg-white p-6">
            <Skeleton className="h-3.5 w-35" />
            {ROW_WIDTHS.slice(0, rows).map((width) => (
                <div key={width} className="flex items-center gap-3">
                    <Skeleton round className="size-9 shrink-0" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1.75">
                        <Skeleton className={`h-2.75 max-w-full ${width}`} />
                        <Skeleton className="h-2.25 w-28.5" />
                    </div>
                </div>
            ))}
        </div>
    );
}

function MobileAgenda() {
    return (
        <div className="flex flex-col gap-4 lg:hidden">
            <Segment className="w-full" />
            <div className="flex justify-center gap-1.5">
                {DAYS.map((day) => (
                    <div key={day} className={`flex flex-1 flex-col items-center gap-1.5 rounded-xl py-2 ${day === 2 ? "bg-white" : ""}`}>
                        <Skeleton className="h-2 w-5" />
                        <Skeleton round className="size-7" />
                    </div>
                ))}
            </div>
            <div className="flex flex-col gap-2.5">
                {MOBILE_ROW_WIDTHS.map((width) => (
                    <div key={width} className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-[0_1px_1px_rgba(32,36,27,0.05)]">
                        <Skeleton className="h-9 w-1 shrink-0 rounded-full" />
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                            <Skeleton className={`h-3 max-w-full ${width}`} />
                            <Skeleton className="h-2.25 w-30" />
                        </div>
                        <Skeleton round className="size-7 shrink-0" />
                    </div>
                ))}
            </div>
        </div>
    );
}

type DashboardSkeletonProps = {
    header?: boolean;
};

export function DashboardSkeleton({ header = true }: DashboardSkeletonProps) {
    return (
        <div role="status" aria-busy="true" aria-label="Chargement du tableau de bord">
            {header && <HeaderSkeleton />}
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6">
                <DesktopCalendar />
                <MobileAgenda />
                <aside className="hidden flex-col gap-6 lg:flex">
                    <PanelSkeleton rows={4} />
                    <PanelSkeleton rows={3} />
                </aside>
            </div>
        </div>
    );
}
