"use client";

export function OfflineRetryButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="rounded-xl bg-brand-dark px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-press focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-dark"
    >
      Réessayer
    </button>
  );
}

