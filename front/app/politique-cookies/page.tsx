import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Politique de cookies — Homee'z",
  description: "Politique de cookies de l'application Homee'z.",
};

export default function PolitiqueCookiesPage() {
  return (
    <main className="flex-1 bg-background px-6 py-12">
      <div className="mx-auto flex max-w-[712px] flex-col gap-10">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="font-heading text-xl font-extrabold text-ink"
          >
            Homee<span className="text-brand">&apos;z</span>
          </Link>
          <Link
            href="/"
            className="text-sm font-semibold text-ink hover:underline"
          >
            Retour
          </Link>
        </header>

        <div className="flex flex-col gap-8">
          <h1 className="font-heading text-[32px] font-extrabold text-ink">
            Politique de cookies
          </h1>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Qu&apos;est-ce qu&apos;un cookie ?
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Un cookie est un petit fichier déposé sur votre appareil lors de
              votre navigation. Il permet notamment de maintenir votre session
              ouverte et de sécuriser vos échanges entre les pages de
              l&apos;application.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Les cookies et traceurs utilisés par Homee&apos;z
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Homee&apos;z utilise uniquement des traceurs strictement
              nécessaires au fonctionnement et à la sécurité du service, qui ne
              requièrent pas de consentement préalable :
            </p>
            <ul className="list-disc pl-5 text-[14.5px] leading-6 text-muted">
              <li>
                <strong>Cookies de session et d&apos;authentification</strong> :
                indispensables pour identifier votre session, sécuriser vos
                échanges et maintenir votre connexion active sans avoir à vous
                reconnecter à chaque page ;
              </li>
              <li>
                <strong>Cookies temporaires de sécurité</strong> : utilisés
                uniquement pendant quelques minutes le temps de finaliser une
                vérification en deux étapes ou une connexion via Google ;
              </li>
              <li>
                <strong>Préférence d&apos;affichage locale</strong> : mémorise
                uniquement le fait que vous avez fermé le bandeau
                d&apos;information sur les cookies.
              </li>
            </ul>
            <p className="text-[14.5px] leading-6 text-muted">
              Aucun cookie publicitaire ou de pistage n&apos;est déposé. Pour
              la mesure d&apos;audience technique éventuelle, Homee&apos;z
              intègre Plausible Analytics, configuré sans dépôt de cookies
              conformément aux recommandations de la CNIL.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Durée de conservation
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Les cookies de session restent actifs jusqu&apos;à 7 jours maximum
              (ou sont supprimés dès que vous vous déconnectez). Les cookies
              temporaires liés à une vérification en cours expirent
              automatiquement au bout de quelques minutes.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Gestion des cookies
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Ces cookies étant indispensables à l&apos;authentification et à la
              sécurité du compte, ils ne peuvent pas être désactivés depuis
              l&apos;application : les bloquer dans votre navigateur vous
              empêchera de rester connecté. Vous pouvez à tout moment vous
              déconnecter ou supprimer ces cookies depuis les paramètres de
              votre navigateur. Pour en savoir plus sur vos données, consultez
              notre{" "}
              <Link
                href="/politique-confidentialite"
                className="font-semibold text-ink underline"
              >
                politique de confidentialité
              </Link>
              .
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Contact
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Pour toute question relative à cette politique, vous pouvez écrire
              à{" "}
              <a
                href="mailto:contact@home-ez.app"
                className="font-semibold text-ink underline"
              >
                contact@home-ez.app
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
