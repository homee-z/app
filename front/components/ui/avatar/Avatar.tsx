import { User, Users } from "lucide-react";

const SIZE = {
    20: "size-5 text-[10px]",
    26: "size-6.5 text-xs",
    28: "size-7 text-xs",
    34: "size-8.5 text-sm",
    40: "size-10 text-base",
    56: "size-14 text-xl",
} as const;

const ICON = {
    20: "size-3",
    26: "size-3.5",
    28: "size-3.5",
    34: "size-4",
    40: "size-5",
    56: "size-7",
} as const;

export type AvatarSize = keyof typeof SIZE;

type AvatarProps = {
    firstName?: string;
    size?: AvatarSize;
    isMe?: boolean;
    variant?: "member" | "unassigned" | "household" | "pending" | "overflow";
    stacked?: boolean;
    count?: undefined | number;
    src?: string | null;
};

export function Avatar({
    firstName = "",
    size = 26,
    isMe = false,
    variant = "member",
    stacked = false,
    count,
    src,
}: AvatarProps) {
    const initial = firstName ? firstName.charAt(0).toUpperCase() : "?";

    const label = {
        member: isMe ? `${firstName} (moi)` : firstName,
        unassigned: "Non assigné",
        household: "Tout le foyer",
        pending: `${firstName} (invitation en attente)`,
        overflow: `${count} autres membres`
    }[variant];

    const tone = {
        member: isMe ? "bg-brand text-white" : "bg-skeleton text-ink-muted",
        unassigned: "border border-dashed border-ink-faint bg-white text-ink-soft",
        household: "bg-brand-pale text-brand",
        pending: "border border-dashed border-ink-faint bg-white text-ink-soft",
        overflow: "bg-ink-strong text-white",
    }[variant];

    const content = variant === "unassigned" ? <User className={ICON[size]} /> : variant === "household" ? <Users className={ICON[size]} /> : variant === "overflow" ? `+${count}` : initial;

    if (variant === "member" && src) {
        return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
                src={src}
                alt={label}
                className={`shrink-0 rounded-full object-cover ${SIZE[size]} ${stacked ? "ring-2 ring-white" : ""}`}
            />
        );
    }

    return (
        <span
            aria-label={label}
            className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-extrabold ${SIZE[size]} ${tone} ${stacked ? "ring-2 ring-white" : ""}`}
        >
            {content}
        </span>
    );
}
