"use client";

/** Écran d'erreur commun aux sections de l'app (fichiers error.tsx de Next). */
export function RouteError({ reset }: { reset: () => void }) {
    return (
        <div>
            <h1>Une erreur est survenue</h1>
            <button onClick={reset}>réessayer</button>
        </div>
    );
}
