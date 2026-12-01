type SpinnerProps = {
    size?: 16 | 24 | 40;
    tone?: "brand" | "current";
    className?: string;
};

const SIZES = {
    16: "size-4 border-2",
    24: "size-6 border-[3px]",
    40: "size-10 border-4",
};

const TONES = {
    brand: "border-sand-300 border-t-orange-500",
    current: "border-current/25 border-t-current",
};

export function Spinner({ size = 16, tone = "brand", className = "" }: SpinnerProps) {
    return (
        <span
        aria-hidden="true"
        className={`inline-block shrink-0 animate-spin rounded-full ${SIZES[size]} ${TONES[tone]} ${className}`}
        />
    );
}