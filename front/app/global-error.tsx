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
      <body className="flex min-h-screen flex-col items-center justify-center bg-white px-6 py-12 text-[#20241b] antialiased">
        <main className="flex max-w-[460px] flex-col items-center gap-5 rounded-3xl border border-[#E7E1D7] bg-[#FAF8F4] p-8 text-center">
          <p className="text-xl font-extrabold tracking-tight text-[#20241b]">
            Homee<span className="text-[#c1622a]">&apos;z</span>
          </p>
          <h1 className="text-2xl font-extrabold leading-tight text-[#20241b]">
            Une erreur inattendue est survenue
          </h1>
          <p className="text-sm leading-relaxed text-[#686459]">
            Notre équipe technique a été prévenue automatiquement. Vous pouvez
            réessayer ou revenir à l&apos;accueil.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-11 rounded-xl bg-[#a9501f] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#94441a]"
            >
              Réessayer
            </button>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-xl border border-[#DFD8CE] bg-white px-5 py-2.5 text-sm font-bold text-[#20241b]"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}

