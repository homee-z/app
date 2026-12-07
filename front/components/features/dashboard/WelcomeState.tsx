import Link from "next/link";
import { Bell, BrushCleaning, CalendarDays, ShoppingCart, type LucideIcon } from "lucide-react";

type Shortcut = {
    title: string;
    description: string;
    icon: LucideIcon;
    tone: string;
} & ({ onClick: () => void } | { href: string });

type WelcomeStateProps = {
    householdName: string;
    canCreate: boolean;
    onCreateChore: () => void;
    onCreateEvent: () => void;
};

export function WelcomeState({ householdName, canCreate, onCreateChore, onCreateEvent }: WelcomeStateProps) {
    const shortcuts: Shortcut[] = [
        ...(canCreate
            ? [
                  {
                      title: "Créer une corvée",
                      description: "Répartissez les tâches du quotidien.",
                      icon: BrushCleaning,
                      tone: "bg-brand-pale text-brand",
                      onClick: onCreateChore,
                  },
                  {
                      title: "Planifier un événement",
                      description: "RDV, sorties, anniversaires…",
                      icon: CalendarDays,
                      tone: "bg-success-tint text-success-dark",
                      onClick: onCreateEvent,
                  },
              ]
            : []),
        {
            title: "Ajouter un rappel",
            description: "Pour que personne n’oublie rien.",
            icon: Bell,
            tone: "bg-reminder-tint text-reminder",
            href: "/rappels",
        },
        {
            title: "Faire la liste de courses",
            description: "Une liste partagée par tout le foyer.",
            icon: ShoppingCart,
            tone: "bg-skeleton text-ink-muted",
            href: "/courses",
        },
    ];

    return (
        <section aria-labelledby="welcome-title" className="flex flex-col gap-6 rounded-[20px] border border-line bg-white p-6 lg:p-10">
            <div className="flex flex-col gap-2">
                <h2 id="welcome-title" className="font-display text-xl font-extrabold text-ink lg:text-[22px]">
                    Bienvenue dans {householdName}
                </h2>
                <p className="max-w-xl text-sm text-ink-soft">
                    Votre foyer est tout neuf : rien n’est encore prévu. Commencez par l’une de ces actions, le calendrier se remplira au
                    fur et à mesure.
                </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {shortcuts.map((shortcut) => {
                    const Icon = shortcut.icon;
                    const body = (
                        <>
                            <span className={`flex size-10 items-center justify-center rounded-xl ${shortcut.tone}`}>
                                <Icon size={18} aria-hidden />
                            </span>
                            <span className="text-[14.5px] font-bold text-ink-strong">{shortcut.title}</span>
                            <span className="text-[13px] text-ink-soft">{shortcut.description}</span>
                        </>
                    );
                    const className =
                        "flex h-full w-full cursor-pointer flex-col items-start gap-2 rounded-2xl border border-line bg-surface p-4 text-left hover:border-ink-faint";
                    return (
                        <li key={shortcut.title}>
                            {"href" in shortcut ? (
                                <Link href={shortcut.href} className={className}>
                                    {body}
                                </Link>
                            ) : (
                                <button type="button" onClick={shortcut.onClick} className={className}>
                                    {body}
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
