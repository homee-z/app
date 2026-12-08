"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type InstallableNavigator = Navigator & {
  install?: () => Promise<void>;
  standalone?: boolean;
};

function hasWebInstallApi(): boolean {
  if (typeof Navigator === "undefined") return false;
  return (
    typeof (Navigator.prototype as InstallableNavigator).install === "function"
  );
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as InstallableNavigator;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

export default function PwaInstallSection() {
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    if (isStandaloneMode()) return;

    let installTimer: ReturnType<typeof setTimeout> | undefined;
    if (hasWebInstallApi()) {
      installTimer = setTimeout(() => setCanInstall(true), 0);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredPromptRef.current = event as BeforeInstallPromptEvent;
      if (!hasWebInstallApi()) {
        setCanInstall(true);
      }
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanInstall(false);
      setStatusMessage("Homee'z a bien été installée sur votre appareil.");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      if (installTimer) clearTimeout(installTimer);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (isInstalling) return;
    setIsInstalling(true);

    try {
      if (hasWebInstallApi()) {
        await (window.navigator as InstallableNavigator).install!();
        setStatusMessage("Homee'z a été installée ou ouverte.");
        setCanInstall(false);
      } else if (deferredPromptRef.current) {
        const promptEvent = deferredPromptRef.current;
        deferredPromptRef.current = null;
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;

        if (outcome === "accepted") {
          setStatusMessage("Homee'z a bien été installée sur votre appareil.");
          setCanInstall(false);
        } else {
          setStatusMessage("Installation annulée.");
          setCanInstall(Boolean(deferredPromptRef.current));
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        setStatusMessage("Installation annulée ou interrompue.");
      } else {
        setStatusMessage("L'installation n'a pas pu démarrer.");
      }
    } finally {
      setIsInstalling(false);
    }
  };

  const isVisible = canInstall || Boolean(statusMessage);

  return (
    <section
      id="application"
      aria-labelledby="installer-app-heading"
      hidden={!isVisible}
      className="border-t border-line-soft bg-background"
    >
      <div className="mx-auto grid w-full max-w-[1100px] grid-cols-1 items-center gap-12 px-6 py-16 md:grid-cols-12 md:py-20">
        <div className="flex flex-col items-start gap-5 md:col-span-7">
          <span className="rounded-full bg-brand-wash px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-brand-dark">
            Application mobile &amp; PC
          </span>
          <h2
            id="installer-app-heading"
            className="font-heading text-[26px] font-extrabold leading-tight text-ink md:whitespace-nowrap md:text-[28px] lg:text-[32px]"
          >
            Emportez Homee&apos;z partout avec vous.
          </h2>
          <p className="max-w-xl text-[15.5px] leading-relaxed text-muted">
            Ajoutez l&apos;application directement sur l&apos;écran d&apos;accueil
            de votre téléphone ou de votre ordinateur en un clic, sans passer par
            un store.
          </p>

          <ul className="flex flex-col gap-2.5 text-sm font-medium text-ink">
            {[
              "Lancement direct en plein écran depuis votre écran d'accueil",
              "Listes de courses utilisables même quand le réseau coupe",
              "Mises à jour automatiques et discrètes en arrière-plan",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-dark"
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m20 6-11 11-5-5" />
                  </svg>
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              hidden={!canInstall}
              aria-disabled={isInstalling || undefined}
              onClick={() => void handleInstall()}
              className="hover-lift inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-brand-dark px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-press focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-dark aria-disabled:cursor-wait aria-disabled:opacity-70"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              Installer l&apos;application
            </button>
            <p
              role="status"
              aria-live="polite"
              className="text-sm font-medium text-muted"
            >
              {statusMessage}
            </p>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="relative mx-auto flex items-center justify-center py-4 md:col-span-5"
        >
          <div className="absolute -right-6 -top-2 h-32 w-32 rounded-full bg-brand-soft/75" />
          <div className="absolute -bottom-2 -left-6 h-24 w-24 rounded-full bg-brand-soft/60" />

          <div className="hover-lift relative flex aspect-[6/13] w-[192px] flex-col items-center justify-between gap-3 rounded-[34px] border-[6px] border-ink bg-white px-4 py-5 text-center shadow-[0_24px_48px_rgba(32,36,27,0.14)]">
            <div className="h-1.5 w-14 rounded-full bg-line-sand" />

            <p className="font-heading text-sm font-extrabold text-ink">
              Homee<span className="text-brand">&apos;z</span>
            </p>

            <div className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-brand-soft">
              <Image
                src="/images/hero-family.jpg"
                alt=""
                fill
                sizes="112px"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col items-center gap-1">
              <span className="rounded-full bg-brand-wash px-2.5 py-0.5 text-[10px] font-bold text-brand-dark">
                Bienvenue
              </span>
              <p className="font-heading text-xs font-extrabold leading-snug text-ink">
                Toute la famille, un seul endroit pour s&apos;organiser.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-5 rounded-full bg-brand" />
              <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
              <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
              <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
