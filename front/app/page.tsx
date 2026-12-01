import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ContactForm from "./_components/ContactForm";
import EssentialsShowcase from "./_components/EssentialsShowcase";
import FeaturesGallery from "./_components/FeaturesGallery";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://home-ez.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Homee'z — Organisation familiale, colocation et gestion du foyer",
  description:
    "Calendrier familial partagé, répartition des corvées, listes de courses collaboratives, budget commun, rappels et messagerie privée : Homee'z s'adapte aux familles, familles recomposées, colocations et usages en solo.",
  keywords: [
    "organisation familiale",
    "famille recomposée planning",
    "application colocation",
    "gestion de foyer",
    "calendrier familial partagé",
    "répartition des corvées",
    "liste de courses partagée",
    "budget du foyer",
    "messagerie familiale",
  ],
  openGraph: {
    title: "Homee'z — Toute la famille, un seul endroit pour s'organiser",
    description:
      "Centralisez planning, tâches ménagères, courses, budget et messagerie privée pour votre famille, votre colocation ou votre organisation personnelle.",
    url: siteUrl,
    siteName: "Homee'z",
    locale: "fr_FR",
    type: "website",
    images: [
      {
        url: "/images/hero-family.jpg",
        width: 1024,
        height: 1024,
        alt: "Une famille souriante réunie autour de la table du petit déjeuner",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const usageProfiles = [
  {
    id: "famille",
    badge: "Famille & recomposée",
    title: "Coordonnez parents, enfants et agendas croisés",
    summary:
      "Idéal quand il faut gérer l'école, les activités, les gardes alternées ou les rendez-vous médicaux sans rien laisser passer.",
    rolesNote: "Rôles Administrateur (parents), Membre & Invité",
    points: [
      "Un planning commun visible par tous les adultes et grands enfants",
      "Des corvées attribuées clairement pour responsabiliser chacun",
      "Des rappels partagés pour les papiers d'école et affaires à prévoir",
    ],
    ctaLabel: "Créer notre espace famille",
  },
  {
    id: "colocation",
    badge: "Colocation",
    title: "Partagez le quotidien de l'appart sans prise de tête",
    summary:
      "Conçu pour garder une bonne ambiance à la maison : qui fait le ménage cette semaine, qui rachète quoi et combien on dépense ensemble.",
    rolesNote: "Équilibre entre colocataires sans relances gênantes",
    points: [
      "Listes de courses partagées pour les produits communs",
      "Suivi simple du budget mensuel et des factures de la coloc",
      "Messagerie dédiée pour prévenir des visites ou imprévus",
    ],
    ctaLabel: "Lancer notre colocation",
  },
  {
    id: "solo",
    badge: "En solo",
    title: "Centralisez votre maison et vos routines au même endroit",
    summary:
      "Pas besoin de vivre à plusieurs pour alléger votre charge mentale : pilotez votre semaine, vos courses et vos comptes depuis une seule interface.",
    rolesNote: "Évolutif : invitez un proche ponctuellement si besoin",
    points: [
      "Agenda personnel, tâches de la semaine et rappels du matin",
      "Suivi de votre budget mensuel et de vos listes de courses",
      "Possibilité d'ouvrir un accès limité via le rôle Invité",
    ],
    ctaLabel: "Commencer mon espace perso",
  },
];

const faqItems = [
  {
    question: "Comment fonctionne Homee'z pour organiser son foyer ?",
    answer:
      "Créez un compte personnel en quelques instants (par e-mail ou via Google), puis créez votre foyer ou rejoignez un foyer existant grâce à un code d'invitation. Tous les membres retrouvent immédiatement le calendrier, les corvées, les listes de courses, le budget, les rappels et la messagerie.",
  },
  {
    question:
      "Quelle différence entre un usage famille, famille recomposée, colocation ou solo ?",
    answer:
      "Les mêmes outils s'adaptent grâce aux trois rôles du foyer : Administrateur (qui gère les membres et les paramètres), Membre (qui participe au quotidien) et Invité (accès ponctuel). Une famille peut encadrer l'usage des enfants, une famille recomposée garder la visibilité sur les semaines partagées, une colocation répartir corvées et budget, et une personne seule centraliser tout son quotidien.",
  },
  {
    question: "Comment gérer l'accès des enfants dans le foyer ?",
    answer:
      "Un parent ou tuteur légal crée le foyer avec le rôle d'administrateur et gère les invitations des autres membres. Pour les mineurs de moins de 15 ans, l'inscription et l'utilisation se font sous la responsabilité et avec l'accord d'un représentant légal.",
  },
  {
    question: "Puis-je utiliser Homee'z sur ordinateur et sur téléphone ?",
    answer:
      "Oui. Homee'z est une application web accessible depuis n'importe quel navigateur sur ordinateur, tablette ou smartphone, afin que chaque membre consulte les mêmes informations à jour à la maison comme en déplacement.",
  },
  {
    question: "Comment sont protégées les données de notre foyer ?",
    answer:
      "Homee'z n'affiche aucune publicité et n'utilise aucun traceur publicitaire. Vous pouvez activer la double authentification sur votre compte, consulter vos appareils connectés et supprimer vos données à tout moment depuis vos paramètres de sécurité.",
  },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#a9501f]";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-ink">
      <a
        href="#contenu-principal"
        className="skip-link fixed left-4 top-4 z-50 rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a9501f]"
      >
        Aller au contenu principal
      </a>

      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-6 px-6 py-6">
        <Link
          href="/"
          className={`rounded-lg font-heading text-xl font-extrabold text-ink ${focusRing}`}
        >
          Homee<span className="text-brand">&apos;z</span>
        </Link>
        <nav aria-label="Navigation principale" className="flex items-center gap-5 sm:gap-6">
          <a
            href="#usages"
            className={`hidden text-sm font-semibold text-muted hover:text-ink md:inline-flex ${focusRing}`}
          >
            Usages
          </a>
          <a
            href="#essentiels"
            className={`hidden text-sm font-semibold text-muted hover:text-ink sm:inline-flex ${focusRing}`}
          >
            Les essentiels
          </a>
          <a
            href="#faq"
            className={`hidden text-sm font-semibold text-muted hover:text-ink lg:inline-flex ${focusRing}`}
          >
            FAQ
          </a>
          <a
            href="#contact"
            className={`hidden text-sm font-semibold text-muted hover:text-ink lg:inline-flex ${focusRing}`}
          >
            Contact
          </a>
          <Link
            href="/login"
            className={`inline-flex min-h-10 items-center text-sm font-semibold text-ink hover:underline ${focusRing}`}
          >
            Se connecter
          </Link>
          <Link
            href="/register"
            className={`inline-flex min-h-10 items-center rounded-xl bg-[#a9501f] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#94441a] ${focusRing}`}
          >
            S&apos;inscrire
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero chaleureux d'origine + photo famille */}
        <section className="mx-auto w-full max-w-[1200px] px-6 py-10 md:py-16">
          <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
            <div className="animate-soft-rise flex max-w-[480px] flex-col gap-6">
              <h1
                id="contenu-principal"
                tabIndex={-1}
                className="font-heading text-4xl font-extrabold leading-[1.1] text-ink outline-none md:text-5xl"
              >
                Toute la famille, <span className="text-brand">un seul endroit</span> pour s&apos;organiser.
              </h1>
              <p className="text-lg leading-relaxed text-muted">
                Calendrier, tâches, courses et budget : Homee&apos;z rassemble le quotidien de votre foyer dans une appli
                simple et rassurante.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className={`hover-lift inline-flex min-h-12 items-center rounded-xl bg-[#a9501f] px-7 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#94441a] ${focusRing}`}
                >
                  Créer mon compte gratuitement
                </Link>
                <a
                  href="#fonctionnalites"
                  className={`inline-flex min-h-10 items-center text-sm font-bold text-ink hover:underline ${focusRing}`}
                >
                  Découvrir les fonctionnalités →
                </a>
              </div>
            </div>

            <div className="animate-soft-rise relative mx-auto h-[320px] w-[320px] sm:h-[380px] sm:w-[380px] md:h-[420px] md:w-[420px]">
              <div
                aria-hidden="true"
                className="absolute -right-5 -top-7 h-28 w-28 rounded-[45%_55%_60%_40%/50%_45%_55%_50%] bg-brand-soft/80"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-5 -left-6 h-36 w-36 rounded-full bg-brand-soft/65"
              />
              <div className="relative h-full w-full overflow-hidden rounded-[46%_54%_52%_48%/48%_44%_56%_52%] border-8 border-brand-soft bg-brand-soft/50 shadow-[0_24px_48px_rgba(32,36,27,0.1)]">
                <Image
                  src="/images/hero-family.jpg"
                  alt="Une famille souriante réunie autour de la table de la cuisine au petit déjeuner"
                  fill
                  priority
                  sizes="(max-width: 640px) 320px, (max-width: 768px) 380px, 420px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Galerie photo interactive : hover élargit, clic redirige */}
        <section id="fonctionnalites" className="mx-auto w-full max-w-[1200px] px-6 py-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-2">
              <h2 className="font-heading text-[28px] font-extrabold text-ink md:text-[38px]">
                Tout ce qu&apos;il faut pour souffler un peu.
              </h2>
              <p className="text-base text-muted">
                Six essentiels du quotidien familial, réunis au même endroit. Survolez une photo ou cliquez pour accéder au détail.
              </p>
            </div>
            <Link
              href="/register"
              className={`inline-flex shrink-0 items-center text-sm font-bold text-[#a9501f] hover:underline ${focusRing}`}
            >
              Ouvrir un foyer →
            </Link>
          </div>

          <FeaturesGallery />
        </section>

        {/* Nouvelle section complète : distinctions Famille / Famille recomposée, Colocation et Usage seul */}
        <section
          id="usages"
          className="border-t border-[#ECE8E0]/80 bg-white"
        >
          <div className="mx-auto w-full max-w-[1200px] px-6 py-16 md:py-20">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-[680px]">
                <p className="text-xs font-extrabold uppercase tracking-widest text-[#a9501f]">
                  À chacun son organisation
                </p>
                <h2 className="mt-2 font-heading text-[28px] font-extrabold leading-tight text-ink md:text-[36px]">
                  Une appli qui s&apos;adapte à votre foyer, pas l&apos;inverse
                </h2>
                <p className="mt-3 text-[15.5px] leading-relaxed text-muted">
                  Famille nombreuse ou recomposée, colocation ou quotidien en solo : retrouvez les mêmes outils
                  essentiels, ajustés à votre mode de vie.
                </p>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {usageProfiles.map((profile) => (
                <article
                  key={profile.id}
                  className="hover-lift flex flex-col justify-between gap-6 rounded-3xl border border-[#E7E1D7] bg-[#FAF8F4] p-7 shadow-2xs"
                >
                  <div className="flex flex-col gap-4">
                    <span className="inline-flex w-fit rounded-full bg-brand-soft px-3.5 py-1 text-xs font-extrabold text-[#a9501f]">
                      {profile.badge}
                    </span>

                    <h3 className="font-heading text-xl font-extrabold leading-snug text-ink">
                      {profile.title}
                    </h3>

                    <p className="text-[14.5px] leading-relaxed text-muted">
                      {profile.summary}
                    </p>

                    <ul className="mt-1 flex flex-col gap-2.5 text-[14px] text-ink">
                      {profile.points.map((point) => (
                        <li key={point} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col gap-4 border-t border-[#E7E1D7] pt-5">
                    <p className="text-xs font-semibold text-muted">
                      {profile.rolesNote}
                    </p>
                    <Link
                      href="/register"
                      className={`inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#a9501f]/25 bg-white px-4 py-2.5 text-sm font-bold text-[#a9501f] transition-colors hover:bg-[#a9501f] hover:text-white ${focusRing}`}
                    >
                      {profile.ctaLabel} →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section SEO : les 6 essentiels alternés gauche/droite avec visuels variés */}
        <section
          id="essentiels"
          className="border-y border-[#ECE8E0]/80 bg-[#FAF8F4]"
        >
          <div className="mx-auto w-full max-w-[1200px] px-6 py-16 md:py-24">
            <div className="max-w-[700px]">
              <h2 className="font-heading text-[28px] font-extrabold leading-tight text-ink md:text-[38px]">
                Une application d&apos;organisation familiale pensée pour alléger la charge mentale
              </h2>
              <p className="mt-3 text-[15.5px] leading-relaxed text-muted">
                Entre l&apos;école, le travail, les courses et les rendez-vous, il devient vite difficile de tout retenir.
                Homee&apos;z remplace les post-its sur le réfrigérateur et les messages éparpillés par un espace commun clair
                pour toute la maison.
              </p>
            </div>

            <EssentialsShowcase />

            <div className="mt-16 flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#E7E1D7] bg-white px-7 py-6 sm:flex-row sm:items-center">
              <div>
                <p className="font-heading text-lg font-extrabold text-ink">
                  Envie de tester ces six outils avec votre maison ?
                </p>
                <p className="text-sm text-muted">
                  Créez votre compte et invitez vos proches par code en moins de deux minutes.
                </p>
              </div>
              <Link
                href="/register"
                className={`hover-lift inline-flex min-h-11 shrink-0 items-center rounded-xl bg-[#a9501f] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#94441a] ${focusRing}`}
              >
                Démarrer gratuitement
              </Link>
            </div>
          </div>
        </section>

        {/* Fin 1 : Créer un compte */}
        <section id="creer-compte" className="mx-auto w-full max-w-[1200px] px-6 pt-16">
          <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl bg-[#a9501f] px-8 py-10 text-white md:flex-row md:items-center md:px-12 md:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10"
            />
            <div className="relative z-10 flex flex-col gap-2">
              <h2 className="font-heading text-2xl font-extrabold md:text-[32px]">
                Prêts à souffler un peu ?
              </h2>
              <p className="max-w-[460px] text-[15px] text-white/90">
                Créez votre compte, ajoutez votre famille, votre colocation ou démarrez en solo en quelques minutes.
              </p>
            </div>
            <div className="relative z-10 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex min-h-12 items-center rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-[#a9501f] transition-colors hover:bg-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
              >
                Créer un compte
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-12 items-center rounded-xl border border-white/40 px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
              >
                Se connecter
              </Link>
            </div>
          </div>
        </section>

        {/* Fin 2 : FAQ */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="mx-auto w-full max-w-[1200px] px-6 py-16 md:py-20"
        >
          <div className="mx-auto max-w-[820px]">
            <div className="flex flex-col gap-2 text-center">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#a9501f]">
                Besoin de précisions ?
              </p>
              <h2
                id="faq-heading"
                className="font-heading text-[28px] font-extrabold text-ink md:text-[34px]"
              >
                Questions fréquentes
              </h2>
            </div>

            <div className="mt-8 flex flex-col divide-y divide-[#E7E1D7] rounded-3xl border border-[#E7E1D7] bg-[#FAF8F4] px-6 py-2">
              {faqItems.map((item) => (
                <details key={item.question} className="faq-item py-4">
                  <summary className="font-heading text-[15px] font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#a9501f]">
                    {item.question}
                  </summary>
                  <p className="pt-3 pl-7 text-[14.5px] leading-relaxed text-muted">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>

            <div className="mt-6 text-center">
              <Link
                href="/register"
                className={`inline-flex items-center text-sm font-bold text-[#a9501f] hover:underline ${focusRing}`}
              >
                Tout est clair ? Créer mon foyer maintenant →
              </Link>
            </div>
          </div>
        </section>

        {/* Fin 3 : Formulaire de contact */}
        <section
          id="contact"
          className="border-t border-[#ECE8E0]/80 bg-[#FAF8F4]"
        >
          <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 gap-12 px-6 py-16 md:py-20 lg:grid-cols-12">
            <div className="flex flex-col gap-5 lg:col-span-5">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#a9501f]">
                Contact
              </p>
              <h2
                id="contact-heading"
                className="font-heading text-[28px] font-extrabold leading-tight text-ink md:text-[34px]"
              >
                Une question sur Homee&apos;z ? Écrivez-nous.
              </h2>
              <p className="text-[15px] leading-relaxed text-muted">
                Un doute sur l&apos;organisation de votre foyer, une remarque sur
                une fonctionnalité ou une question sur vos données personnelles ?
                L&apos;équipe Homee&apos;z vous répond directement.
              </p>

              <div className="mt-2 flex flex-col gap-3 rounded-2xl border border-[#E7E1D7] bg-white p-5 text-sm">
                <p className="font-heading font-bold text-ink">
                  Contact direct par e-mail
                </p>
                <a
                  href="mailto:contact@home-ez.app"
                  className={`w-fit font-bold text-[#a9501f] underline ${focusRing}`}
                >
                  contact@home-ez.app
                </a>
                <p className="text-xs leading-relaxed text-muted">
                  Consultez notre{" "}
                  <Link
                    href="/politique-confidentialite"
                    className="font-semibold text-ink underline"
                  >
                    politique de confidentialité
                  </Link>{" "}
                  pour en savoir plus sur la protection de vos échanges.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 border-t border-[#ECE8E0] px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex max-w-[260px] flex-col gap-2.5">
          <Link
            href="/"
            className={`w-fit rounded-lg font-heading text-lg font-extrabold text-ink ${focusRing}`}
          >
            Homee<span className="text-brand">&apos;z</span>
          </Link>
          <p className="text-[13.5px] text-muted">
            La vie de famille, simplifiée au quotidien.
          </p>
        </div>

        <nav aria-label="Liens légaux" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link
            href="/mentions-legales"
            className={`text-[13.5px] font-semibold text-ink hover:underline ${focusRing}`}
          >
            Mentions légales
          </Link>
          <Link
            href="/cgu"
            className={`text-[13.5px] font-semibold text-ink hover:underline ${focusRing}`}
          >
            CGU
          </Link>
          <Link
            href="/politique-confidentialite"
            className={`text-[13.5px] font-semibold text-ink hover:underline ${focusRing}`}
          >
            Confidentialité
          </Link>
          <Link
            href="/politique-cookies"
            className={`text-[13.5px] font-semibold text-ink hover:underline ${focusRing}`}
          >
            Politique de cookies
          </Link>
        </nav>

        <p className="text-xs text-muted">
          © 2026 Homee&apos;z. Tous droits réservés.
        </p>
      </footer>
    </div>
  );
}
