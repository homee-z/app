"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  retry,
  reset,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
  reset?: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  const handleRetry = () => {
    if (retry) {
      retry();
    } else if (reset) {
      reset();
    } else {
      window.location.reload();
    }
  };

  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col items-center justify-center bg-white px-6 py-12 text-ink antialiased">
        <main className="flex max-w-[460px] flex-col items-center gap-5 rounded-3xl border border-line-warm bg-surface-warm p-8 text-center">
          <p className="text-xl font-extrabold tracking-tight text-ink">
            Homee<span className="text-brand">&apos;z</span>
          </p>
          <h1 className="text-2xl font-extrabold leading-tight text-ink">
            Une erreur inattendue est survenue
          </h1>
          <p className="text-sm leading-relaxed text-muted">
            Notre équipe technique a été prévenue automatiquement. Vous pouvez
            réessayer ou revenir à l&apos;accueil.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-11 rounded-xl bg-brand-dark px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-press"
            >
              Réessayer
            </button>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-xl border border-line-stone bg-white px-5 py-2.5 text-sm font-bold text-ink"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}

