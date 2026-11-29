export function Loader({ label = "Chargement…" }: { label?: string }) {
    return (
        <div role="status" className="flex flex-col items-center justify-center gap-2 py-12 text-[#8a8577]">
            <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
            <span className="text-[13px]">{label}</span>
        </div>
    );
}