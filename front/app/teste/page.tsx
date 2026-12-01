// app/test-toast-modal/page.tsx (temporaire)
"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/modal/Modal";
import { ConfirmDialog } from "@/components/ui/modal/ConfirmDialog";
import { useNotification } from "@/hooks/useNotification";

export default function Page() {
    const toast = useNotification();
    const [formOpen, setFormOpen] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    function remove() {
        setDeleting(true);
        setTimeout(() => {
        setDeleting(false);
        setConfirmOpen(false);
        toast.success("Liste supprimée", {
            action: { label: "Annuler", onClick: () => toast.info("Suppression annulée") },
        });
        }, 2000);
    }

    return (
        <div className="flex flex-wrap gap-3 p-6">
        <Button onClick={() => setFormOpen(true)}>Ouvrir la modale</Button>
        <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Confirmation, puis toast
        </Button>

        <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Créer une corvée">
            <p className="text-sm text-ink-400">Déclenche des toasts pendant que la fenêtre est ouverte.</p>
            <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" onClick={() => toast.success("Corvée créée", { message: "Visible au-dessus de la modale." })}>
                Succès
            </Button>
            <Button
                variant="danger-secondary"
                onClick={() =>
                toast.error("Échec de l'enregistrement", {
                    message: "Reste affiché jusqu'à la croix.",
                    action: { label: "Réessayer", onClick: () => toast.info("Nouvelle tentative…") },
                })
                }
            >
                Erreur
            </Button>
            </div>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Fermer</Button>
        </Modal>

        <ConfirmDialog
            open={confirmOpen}
            title="Supprimer cette liste ?"
            message="Elle sera supprimée pour tout le foyer."
            confirmLabel="Supprimer"
            loadingLabel="Suppression…"
            icon={<Trash2 size={20} aria-hidden="true" />}
            danger
            loading={deleting}
            onConfirm={remove}
            onCancel={() => setConfirmOpen(false)}
        />
        </div>
    );
}