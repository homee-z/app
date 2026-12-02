import { Avatar } from "@/components/ui/avatar/Avatar";
import { AvatarGroup } from "@/components/ui/avatar/AvatarGroup";

const SIZES = [20, 26, 34, 40, 56] as const;

const MEMBERS = [
  { id: "1", firstName: "Léa" },   // c'est moi
  { id: "2", firstName: "Tom" },
  { id: "3", firstName: "Marie" },
  { id: "4", firstName: "Idriss" },
  { id: "5", firstName: "Sofia" },
  { id: "6", firstName: "Noah" },
  { id: "7", firstName: "élodie" }, // minuscule : doit afficher "É"
];

const ME = "1";

export default function TestAvatarPage() {
    return (
        <main className="space-y-8 p-8">
        <section>
            <h2 className="mb-3 font-bold">Tailles : autres membres</h2>
            <div className="flex items-end gap-4">
            {SIZES.map((s) => (
                <Avatar key={s} firstName="Tom" size={s} />
            ))}
            </div>
        </section>

        <section>
            <h2 className="mb-3 font-bold">Tailles : moi</h2>
            <div className="flex items-end gap-4">
            {SIZES.map((s) => (
                <Avatar key={s} firstName="Léa" size={s} isMe />
            ))}
            </div>
        </section>

        <section>
            <h2 className="mb-3 font-bold">Cas particuliers</h2>
            <div className="flex items-end gap-4">
            <Avatar variant="unassigned" size={40} />
            <Avatar variant="household" size={40} />
            <Avatar variant="pending" firstName="Noah" size={40} />
            <Avatar variant="overflow" count={2} size={40} />
            <Avatar firstName="" size={40} />
            </div>
        </section>

        <section>
            <h2 className="mb-3 font-bold">Pile de 7 membres (max 5 → +2)</h2>
            <div className="flex items-center gap-3">
            <AvatarGroup members={MEMBERS} currentUserId={ME} />
            <span className="text-sm text-ink-400">7 membres</span>
            </div>
        </section>

        <section>
            <h2 className="mb-3 font-bold">Pile de 3 (pas de +N)</h2>
            <AvatarGroup members={MEMBERS.slice(0, 3)} currentUserId={ME} size={34} />
        </section>

        <section>
            <h2 className="mb-3 font-bold">Pile de 5 pile (pas de +N non plus)</h2>
            <AvatarGroup members={MEMBERS.slice(0, 5)} currentUserId={ME} size={40} />
        </section>

        <section>
            <h2 className="mb-3 font-bold">Pile de 7, max 3 (+4) sur fond gris</h2>
            <div className="inline-block rounded-xl bg-sand-50 p-4">
            <AvatarGroup members={MEMBERS} currentUserId={ME} max={3} size={56} />
            </div>
        </section>
        </main>
    );
}