import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Politique de confidentialité — Homee'z",
  description:
    "Politique de confidentialité et protection des données personnelles (RGPD) de Homee'z.",
};

export default function PolitiqueConfidentialitePage() {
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
            Politique de confidentialité
          </h1>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              1. Responsable du traitement
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Les données personnelles collectées sur Homee&apos;z sont traitées
              par l&apos;équipe des quatre cofondateurs du projet Homee&apos;z
              dans le cadre du fonctionnement du service d&apos;organisation
              familiale et de colocation.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              2. Données collectées
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Homee&apos;z collecte uniquement les données nécessaires à la
              création de votre compte, à sa sécurité et aux fonctionnalités de
              votre foyer :
            </p>
            <ul className="list-disc pl-5 text-[14.5px] leading-6 text-muted">
              <li>
                <strong>Identité et profil :</strong> prénom, nom, adresse
                e-mail, rôle au sein du foyer et photo de profil éventuelle ;
              </li>
              <li>
                <strong>Authentification et sécurité :</strong> données de
                connexion sécurisées (mot de passe protégé de manière
                irréversible, paramètres de double authentification, identifiant
                Google si vous choisissez la connexion Google), sessions actives
                et informations techniques liées à la sécurité des connexions
                (adresse IP et horodatage) ;
              </li>
              <li>
                <strong>Contenus du foyer :</strong> nom du foyer, listes de
                courses, tâches et corvées, budget partagé, messages, rappels et
                événements créés au sein de votre foyer.
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              3. Finalités du traitement
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Vos données servent exclusivement à assurer l&apos;authentification,
              la protection de votre compte contre les accès non autorisés, le
              partage collaboratif des outils du foyer et l&apos;envoi des
              e-mails de service (confirmation d&apos;adresse, réinitialisation
              de mot de passe, alertes de sécurité). Si une mesure d&apos;audience
              est activée (Plausible), elle fonctionne sans cookies et de façon
              anonyme.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              4. Protection des utilisateurs mineurs
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Homee&apos;z pouvant être utilisé dans un cadre familial,
              l&apos;inscription et l&apos;utilisation du service par un mineur
              de moins de 15 ans (ou selon l&apos;âge de majorité numérique
              applicable dans son pays) doivent se faire avec l&apos;accord et
              sous la responsabilité d&apos;un titulaire de l&apos;autorité
              parentale (administrateur du foyer).
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              5. Hébergement et sous-traitants
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Homee&apos;z prévoit un hébergement en France ou en Union
              européenne conforme au RGPD (l&apos;hébergeur définitif est en
              cours de choix). Les seules données échangées avec des services
              tiers concernent les fonctionnalités explicitement activées par
              l&apos;utilisateur, notamment l&apos;authentification Google OAuth.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              6. Durée de conservation et sécurité
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Les données de votre compte sont conservées tant que celui-ci est
              actif. Les sessions de connexion expirent après 7 jours ou dès
              déconnexion manuelle depuis vos{" "}
              <Link
                href="/parametres/securite"
                className="font-semibold text-ink underline"
              >
                paramètres de sécurité
              </Link>
              . Les mots de passe et données d&apos;authentification sont
              protégés selon les bonnes pratiques de sécurité et les échanges
              sont chiffrés.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              7. Vos droits (RGPD)
            </h2>
            <p className="text-[14.5px] leading-6 text-muted">
              Conformément au Règlement Général sur la Protection des Données
              (RGPD), vous disposez d&apos;un droit d&apos;accès, de
              rectification et de suppression de vos données. Vous pouvez
              modifier vos informations depuis votre profil, supprimer votre
              compte à tout moment depuis vos paramètres de sécurité, ou nous
              contacter à{" "}
              <a
                href="mailto:contact@home-ez.app"
                className="font-semibold text-ink underline"
              >
                contact@home-ez.app
              </a>
              . Consultez également notre{" "}
              <Link
                href="/politique-cookies"
                className="font-semibold text-ink underline"
              >
                politique de cookies
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

