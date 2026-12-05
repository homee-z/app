import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Mentions légales — Homee'z",
  description: "Mentions légales de l'application Homee'z.",
};

export default function MentionsLegalesPage() {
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
            Mentions légales
          </h1>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Éditeur du site
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Homee&apos;z est un projet étudiant développé par quatre
              cofondateurs qui partagent la responsabilité technique,
              fonctionnelle et éditoriale du service.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Hébergement
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Le service Homee&apos;z est en cours de déploiement. Il sera
              hébergé sur un serveur situé en France ou en Union européenne
              (les coordonnées exactes de l&apos;hébergeur seront ajoutées dès
              la mise en production).
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Propriété intellectuelle
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              L&apos;ensemble des contenus (code source, textes, logos, charte
              graphique, interfaces) présents sur Homee&apos;z est protégé par
              le droit d&apos;auteur. Toute reproduction ou réutilisation sans
              autorisation préalable est interdite, dans le respect des
              licences open source des bibliothèques utilisées.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Données personnelles et cookies
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Les règles relatives aux données personnelles et aux traceurs sont
              détaillées dans notre{" "}
              <Link
                href="/politique-confidentialite"
                className="font-semibold text-ink underline"
              >
                politique de confidentialité
              </Link>{" "}
              et notre{" "}
              <Link
                href="/politique-cookies"
                className="font-semibold text-ink underline"
              >
                politique de cookies
              </Link>
              .
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              Contact
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Pour toute question, vous pouvez écrire à l&apos;équipe
              Homee&apos;z à{" "}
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
