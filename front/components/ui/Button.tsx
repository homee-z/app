import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Spinner } from "@/components/ui/loading/Spinner";

type Variant =
    | "primary"
    | "secondary"
    | "outline"
    | "danger"
    | "danger-secondary"
    | "danger-outline"
    | "danger-light"
    | "danger-ghost"
    | "link"
    | "link-brand"
    | "link-danger"
    | "link-success";

type Size = "md" | "form" | "compact" | "sm" | "xs" | "mini" | "text";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: Size;
    fullWidth?: boolean;
    icon?: ReactNode;
    loading?: boolean;
    loadingLabel?: string;
};

const VARIANTS: Record<Variant, string> = {
    primary: "bg-brand text-white enabled:hover:bg-brand-darker",
    secondary: "border-[1.5px] border-line bg-white text-ink-strong enabled:hover:bg-surface",
    outline: "border border-line bg-white text-ink-strong enabled:hover:bg-surface",
    danger: "bg-danger text-white enabled:hover:bg-danger-dark",
    "danger-secondary": "border-[1.5px] border-danger bg-white text-danger enabled:hover:bg-danger-tint",
    "danger-outline": "border border-danger bg-white text-danger enabled:hover:bg-danger-soft",
    "danger-light": "border border-danger-line bg-white text-danger enabled:hover:bg-danger-soft",
    "danger-ghost": "bg-transparent text-danger enabled:hover:bg-danger-tint",
    link: "text-ink-faint enabled:hover:text-ink",
    "link-brand": "text-brand enabled:hover:underline",
    "link-danger": "text-danger",
    "link-success": "text-success-dark",
};

const GHOST_SIZE = "rounded-xl px-1 py-2 text-[14px]";

const SIZES: Record<Size, string> = {
    md: [
        "rounded-xl h-12 px-6 text-[15px]",
        "ds-sm:h-auto ds-sm:px-[18px] ds-sm:py-[11px] ds-sm:text-[14px]",
        "ds-md:px-[22px] ds-md:py-3",
        "ds-lg:px-7 ds-lg:py-[15px] ds-lg:text-[15.5px]",
    ].join(" "),
    form: "rounded-xl px-[22px] py-3 text-[14px] disabled:opacity-50",
    compact: "rounded-xl px-[18px] py-[11px] text-[13.5px] disabled:opacity-50",
    sm: "rounded-xl px-[18px] py-[11px] text-[13px] lg:text-[13.5px] disabled:opacity-50",
    xs: "rounded-[10px] px-4 py-2 text-[13px] disabled:opacity-50",
    mini: "rounded-[9px] px-3 py-2 text-xs disabled:opacity-60",
    text: "",
};

export function Button({
    variant = "primary",
    size = "md",
    fullWidth = size === "md",
    icon,
    loading = false,
    loadingLabel,
    type = "button",
    disabled,
    children,
    className = "",
    ...rest
}: ButtonProps) {
    const sizeClass = variant === "danger-ghost" && size === "md" ? GHOST_SIZE : SIZES[size];

    return (
        <button
        type={type}
        disabled={disabled || loading}
        aria-busy={loading}
        className={`inline-flex items-center justify-center gap-2 font-bold transition-colors ${fullWidth ? "w-full" : ""} ${VARIANTS[variant]} ${sizeClass} ${
            loading
                ? "cursor-wait opacity-80"
                : "disabled:cursor-not-allowed disabled:opacity-50"
        } ${className}`}
        {...rest}
        >
        {loading ? <Spinner tone={variant === "secondary" || variant === "outline" ? "brand" : "current"} /> : icon}
        {loading ? (loadingLabel ?? children) : children}
        </button>
    );
}
