// components/ui/EmptyState.tsx
import { Button } from "@/components/ui/Button";
import type { HouseholdRole } from "@/types/household-types";

type EmptyStateProps = {
    title: string;
    message?: string;
    icon?: React.ReactNode;
    actionLabel?: string;
    onAction?: () => void;
    role?: HouseholdRole; // le rôle de l'utilisateur, fourni par la page
};

export function EmptyState({ title, message, icon, actionLabel, onAction, role }: EmptyStateProps) {
    
    const canAct = role !== "guest";

    return (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
        {/* ??? 1 : l'icône, seulement si elle existe */}
        {/* ??? 2 : le titre, dans un <h2> */}
        {/* ??? 3 : le message, seulement s'il existe */}
        {/* ??? 4 : un <Button> seulement si canAct ET actionLabel ET onAction */}
        </div>
    );
}