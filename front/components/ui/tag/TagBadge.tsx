const TONE = {
    category: "bg-sand-100 text-ink-600",
    todo: "bg-sand-100 text-ink-600",
    inProgress: "bg-orange-50 text-orange-600",
    done: "bg-green-50 text-green-500",
    late: "bg-red-50 text-red-500",
    soon: "bg-amber-50 text-amber-500",
} as const;

type TagBadgeProps = {
    tone?: keyof typeof TONE;
    children: React.ReactNode;
};

export function TagBadge({ tone = "category", children }: TagBadgeProps) {
    return (
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${TONE[tone]}`}>
            {children}
        </span>
    );
}