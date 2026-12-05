// components/ui/Button.tsx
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

/**
 * md      : taille responsive de la maquette (pages d'auth) — pleine largeur par défaut
 * form    : bouton d'envoi des cartes (px 22, py 12, 14px)
 * compact : bouton d'action des en-têtes et cartes (px 18, py 11, 13.5px)
 * sm      : comme compact mais 13px sous lg
 * xs      : petit bouton d'édition en ligne (rayon 10, px 16, py 8, 13px)
 * mini    : petit bouton des listes (rayon 9, px 12, py 8, 12px)
 * text    : aucune taille imposée, pour les liens-boutons (la taille du texte se passe en className)
 */
type Size = "md" | "form" | "compact" | "sm" | "xs" | "mini" | "text";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: Size;
    /** Prend toute la largeur du parent. Par défaut : oui en taille md, non pour les autres tailles. */
    fullWidth?: boolean;
    icon?: ReactNode;
    loading?: boolean;
    loadingLabel?: string;
};

const VARIANTS: Record<Variant, string> = {
    // Maquette : pas de bordure sur les boutons pleins, bordure 1.5px sur les boutons contour
    primary: "bg-brand text-white hover:bg-brand-darker",
    secondary: "border-[1.5px] border-line bg-white text-ink-strong hover:bg-surface",
    // Contour fin (1px) des cartes : budget, paramètres, partage d'invitation
    outline: "border border-line bg-white text-ink-strong hover:bg-surface",
    danger: "bg-danger text-white hover:bg-danger-dark",
    "danger-secondary": "border-[1.5px] border-danger bg-white text-danger hover:bg-danger-tint",
    "danger-outline": "border border-danger bg-white text-danger hover:bg-danger-soft",
    "danger-light": "border border-danger-line bg-white text-danger hover:bg-danger-soft",
    "danger-ghost": "bg-transparent text-danger hover:bg-danger-tint",
    // Liens-boutons (Modifier, Supprimer, Annuler…) : texte seul
    link: "text-ink-faint hover:text-ink",
    "link-brand": "text-brand hover:underline",
    "link-danger": "text-danger",
    "link-success": "text-success-dark",
};

// Le bouton texte « Supprimer » est compact (padding 8/4, 14px) quel que soit l'écran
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
            loading ? "cursor-wait opacity-80" : "cursor-pointer disabled:cursor-not-allowed"
        } ${className}`}
        {...rest}
        >
        {loading ? <Spinner tone={variant === "secondary" || variant === "outline" ? "brand" : "current"} /> : icon}
        {loading ? (loadingLabel ?? children) : children}
        </button>
    );
}
