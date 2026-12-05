type ProgressBarProps = {
    /** Valeur courante (sur `max`). */
    value: number;
    /** Valeur maximale, 100 par défaut. Si 0, la barre est vide. */
    max?: number;
    /** Couleur de remplissage CSS (ex. couleur de catégorie). Par défaut : orange de la marque. */
    color?: string;
    /** Anime la largeur quand la valeur change. */
    animated?: boolean;
    /** Nom accessible de la barre (ex. « Avancement de la liste Courses »). */
    label?: string;
    className?: string;
};

export function ProgressBar({ value, max = 100, color, animated = false, label, className = "" }: ProgressBarProps) {
    const percent = max === 0 ? 0 : Math.min(100, Math.max(0, Math.round((value / max) * 100)));

    return (
        <div
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={label}
            className={`h-1.5 w-full overflow-hidden rounded-full bg-surface-muted ${className}`}
        >
            <div
                className={`h-full rounded-full ${color ? "" : "bg-brand"} ${animated ? "transition-all" : ""}`}
                style={{ width: `${percent}%`, backgroundColor: color }}
            />
        </div>
    );
}
