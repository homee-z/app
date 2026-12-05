import type { Metadata } from "next";
import Link from "next/link";
import { OfflineRetryButton } from "./_components/offline-retry-button";

export const metadata: Metadata = {
  title: "Hors connexion — Homee'z",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-6 py-24 text-ink">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-line bg-white p-8 text-center shadow-sm">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-wash font-heading text-2xl font-extrabold text-brand">
          H&apos;
        </span>
        <h1 className="font-heading text-2xl font-extrabold text-ink">
          Vous êtes hors connexion
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Impossible de joindre votre foyer Homee&apos;z pour le moment. Vérifiez
          votre connexion Internet puis réessayez.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <OfflineRetryButton />
          <Link
            href="/"
            className="rounded-xl border border-line bg-surface px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-alt"
          >
            Accueil
          </Link>
        </div>
      </div>
    </main>
  );
}

