"use client";

export function OfflineRetryButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="rounded-xl bg-[#a9501f] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#94441a] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#a9501f]"
    >
      Réessayer
    </button>
  );
}

