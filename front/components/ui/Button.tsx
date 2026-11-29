import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "outline" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    loading?: boolean;
};

const STYLES: Record<Variant, string> = {
    primary: "rounded-[10px] border-transparent bg-[#c1622a] text-white hover:bg-[#93481a]",
    outline: "rounded-[12px] border-[#e6e2da] bg-white text-[#25291f] hover:bg-[#faf9f6]",
    danger: "rounded-[12px] border-transparent bg-[#b23a3a] text-white hover:bg-[#962f2f]",
};

export function Button({
    variant = "primary",
    loading = false,
    type = "button",
    disabled,
    children,
    className = "",
    ...rest
}: ButtonProps) {
    return (
        <button
        type={type}
        disabled={disabled || loading}
        aria-busy={loading}
        className={`inline-flex items-center justify-center border px-3 py-3 text-[13px] font-bold transition-colors disabled:opacity-50 ${STYLES[variant]} ${className}`}
        {...rest}
        >
        {loading ? "…" : children}
        </button>
    );
}