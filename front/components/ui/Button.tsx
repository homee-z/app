// components/ui/Button.tsx
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Spinner } from "@/components/ui/loading/Spinner";

type Variant = "primary" | "secondary" | "danger" | "danger-secondary" | "danger-ghost";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    icon?: ReactNode;
    loading?: boolean;
    loadingLabel?: string;
};

const VARIANTS: Record<Variant, string> = {
    // Maquette : pas de bordure sur les boutons pleins, bordure 1.5px sur les boutons contour
    primary: "bg-orange-500 text-white hover:bg-orange-600",
    secondary: "border-[1.5px] border-sand-300 bg-white text-ink-800 hover:bg-sand-50",
    danger: "bg-red-500 text-white hover:bg-red-600",
    "danger-secondary": "border-[1.5px] border-red-500 bg-white text-red-500 hover:bg-red-50",
    "danger-ghost": "bg-transparent text-red-500 hover:bg-red-50",
};

// Le bouton texte « Supprimer » est compact (padding 8/4, 14px) quel que soit l'écran
const GHOST_SIZE = "px-1 py-2 text-[14px]";

const SIZE = [
    "h-12 px-6 text-[15px]",
    "ds-sm:h-auto ds-sm:px-[18px] ds-sm:py-[11px] ds-sm:text-[14px]",
    "ds-md:px-[22px] ds-md:py-3",
    "ds-lg:px-7 ds-lg:py-[15px] ds-lg:text-[15.5px]",
].join(" ");

export function Button({
    variant = "primary",
    icon,
    loading = false,
    loadingLabel,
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
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-colors ${VARIANTS[variant]} ${variant === "danger-ghost" ? GHOST_SIZE : SIZE} ${
            loading ? "cursor-wait opacity-80" : "cursor-pointer disabled:cursor-not-allowed"
        } ${className}`}
        {...rest}
        >
        {loading ? <Spinner tone={variant === "secondary" ? "brand" : "current"} /> : icon}
        {loading ? (loadingLabel ?? children) : children}
        </button>
    );
}
