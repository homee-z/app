"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useDismiss } from "@/hooks/useDismiss";
import { Avatar } from "@/components/ui/avatar/Avatar";
import { HouseholdName } from "@/components/navigation/HouseholdName";
import { RoleGuard } from "@/components/guards/RoleGuard";
import { GuestBadge } from "@/components/ui/GuestMode";
import { useLogout } from "@/hooks/useLogout";
import { useRole } from "@/hooks/useRole";
import { isMembersOnlyPath } from "@/lib/roles";

type NavItem = { href: string; label: string };
type MenuItem = { label: string } & ({ href: string; onSelect?: never } | { onSelect: () => void; href?: never });

const PRIMARY: NavItem[] = [
    { href: "/corvees", label: "Corvées" },
    { href: "/courses", label: "Courses" },
    { href: "/recettes", label: "Recettes" },
];
const MORE: NavItem[] = [
    { href: "/budget", label: "Budget" },
    { href: "/rappels", label: "Rappels" },
    { href: "/chat", label: "Chat" },
];

const ITEM = "rounded-lg px-3.5 py-2 text-[13.5px] font-semibold";
const itemTone = (active: boolean) => (active ? "bg-brand-pale text-brand" : "text-ink-soft");

const PANEL = "flex flex-col items-start gap-0.5 border border-line bg-white p-2.5";

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function Logo({ className, onClick }: { className: string; onClick?: () => void }) {
    return (
        <Link href="/dashboard" onClick={onClick} className={`font-display font-extrabold text-ink ${className}`}>
            home<span className="text-brand">ez</span>
        </Link>
    );
}

function NavLink({ item, pathname, onClick }: { item: NavItem; pathname: string; onClick?: () => void }) {
    const active = isActive(pathname, item.href);
    return (
        <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={onClick}
            className={`block ${ITEM} ${itemTone(active)}`}
        >
            {item.label}
        </Link>
    );
}

function Dropdown({
    id,
    label,
    trigger,
    triggerClassName,
    items,
    pathname,
    align = "left",
    onNavigate,
}: {
    id: string;
    label?: string;
    trigger: ReactNode;
    triggerClassName: string;
    items: MenuItem[];
    pathname: string;
    align?: "left" | "right";
    onNavigate?: () => void;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const close = useCallback(() => setOpen(false), []);
    useDismiss(ref, open, close);

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-label={label}
                aria-haspopup="true"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen((o) => !o)}
                className={triggerClassName}
            >
                {trigger}
            </button>
            {open && (
                <div id={id} className={`absolute top-full z-50 ${align === "right" ? "right-0" : "left-0"} ${PANEL}`}>
                    {items.map((item) => {
                        const done = () => {
                            close();
                            onNavigate?.();
                        };
                        return item.href !== undefined ? (
                            <NavLink key={item.label} item={item} pathname={pathname} onClick={done} />
                        ) : (
                            <button
                                key={item.label}
                                type="button"
                                onClick={() => {
                                    done();
                                    item.onSelect();
                                }}
                                className={`${ITEM} ${itemTone(false)}`}
                            >
                                {item.label}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export function AppNav({ avatarUrl = null }: { avatarUrl?: string | null }) {
    const pathname = usePathname();
    const user = useAuth();

    const [mobileOpen, setMobileOpen] = useState(false);
    const mobileRef = useRef<HTMLDivElement>(null);
    const closeMobile = useCallback(() => setMobileOpen(false), []);
    useDismiss(mobileRef, mobileOpen, closeMobile);

    const { isGuest } = useRole();
    const more = isGuest ? MORE.filter((item) => !isMembersOnlyPath(item.href)) : MORE;
    const moreActive = more.some((item) => isActive(pathname, item.href));

    const logout = useLogout();

    const account: MenuItem[] = [
        { href: "/parametres/profil", label: "Paramètres" },
        { label: "Déconnexion", onSelect: () => void logout() },
    ];

    return (
        <header className="border-b border-line bg-white">
            <nav aria-label="Navigation principale" className="hidden items-center justify-between px-5 py-3.5 ds-md:flex">
                <div className="flex items-center gap-6">
                    <Logo className="text-[18px]" />
                    <ul className="flex items-start gap-1">
                        {PRIMARY.map((item) => (
                            <li key={item.href}>
                                <NavLink item={item} pathname={pathname} />
                            </li>
                        ))}
                        {more.length > 0 && (
                            <li>
                                <Dropdown
                                    id="nav-more"
                                    trigger="Plus ▾"
                                    triggerClassName={`${ITEM} ${itemTone(moreActive)}`}
                                    items={more}
                                    pathname={pathname}
                                />
                            </li>
                        )}
                    </ul>
                </div>

                <div className="flex items-center gap-3.5">
                    <RoleGuard roles={["guest"]}>
                        <GuestBadge />
                    </RoleGuard>
                    <HouseholdName className="font-semibold" />
                    <Dropdown
                        id="nav-account"
                        label="Mon compte"
                        trigger={<Avatar firstName={user.firstName} src={avatarUrl} size={34} isMe />}
                        triggerClassName="flex rounded-full"
                        items={account}
                        pathname={pathname}
                        align="right"
                    />
                </div>
            </nav>

            <div ref={mobileRef} className="relative ds-md:hidden">
                <div className="flex items-center justify-between px-5 py-3.5">
                    <Logo className="text-[17px]" onClick={closeMobile} />
                    <button
                        type="button"
                        aria-label="Menu"
                        aria-expanded={mobileOpen}
                        aria-controls="mobile-nav"
                        onClick={() => setMobileOpen((o) => !o)}
                        className="text-[20px] text-ink"
                    >
                        ☰
                    </button>
                </div>

                {/* Le menu s’affiche par-dessus la page, sous la barre du haut, au lieu de pousser le contenu vers le bas. */}
                {mobileOpen && (
                    <nav
                        id="mobile-nav"
                        aria-label="Navigation principale"
                        className={`absolute inset-x-0 top-full z-50 ${PANEL} border-x-0 shadow-[0_12px_24px_-12px_rgba(0,0,0,0.25)]`}
                    >
                        {[...PRIMARY, ...more].map((item) => (
                            <NavLink key={item.href} item={item} pathname={pathname} onClick={closeMobile} />
                        ))}
                        <div className="flex items-center gap-2.5 pl-3.5 pt-3">
                            <Dropdown
                                id="mobile-account"
                                label="Mon compte"
                                trigger={<Avatar firstName={user.firstName} src={avatarUrl} size={28} isMe />}
                                triggerClassName="flex rounded-full"
                                items={account}
                                pathname={pathname}
                                onNavigate={closeMobile}
                            />
                            <HouseholdName />
                        </div>
                    </nav>
                )}
            </div>
        </header>
    );
}
