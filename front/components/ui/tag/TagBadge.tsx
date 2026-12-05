const TONE = {
    category: "bg-line-soft text-ink-muted",
    todo: "bg-line-soft text-ink-muted",
    inProgress: "bg-brand-pale text-brand-darker",
    done: "bg-success-tint text-success-dark",
    late: "bg-danger-tint text-danger",
    soon: "bg-warning-soft text-warning",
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