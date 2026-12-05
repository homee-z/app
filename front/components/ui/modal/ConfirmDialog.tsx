"use client";
import { Modal } from "@/components/ui/modal/Modal";
import { Button } from "@/components/ui/Button";

type ConfirmDialogProps = {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    loadingLabel?: string;
    danger?: boolean;
    loading?: boolean;
    icon?: React.ReactNode;
    onConfirm: () => void;
    onCancel: () => void;
};

export function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = "Confirmer",
    loadingLabel,
    danger = false,
    loading = false,
    icon,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    // Pas de fermeture (Échap, fond, Annuler) tant que l'action tourne
    const handleCancel = () => {
        if (!loading) onCancel();
    };

    return (
        <Modal
        open={open}
        onClose={handleCancel}
        title={title}
        align="center"
        icon={
            icon ? (
            <span
                className={`flex size-13 items-center justify-center rounded-[26px] ${
                danger ? "bg-danger-tint text-danger" : "bg-brand-pale text-brand"
                }`}
            >
                {icon}
            </span>
            ) : null
        }
        >
        <p className="text-[14px] font-normal leading-normal text-ink-soft">{message}</p>
        <div className="flex w-full gap-2.5">
            <Button className="flex-1" variant="secondary" onClick={handleCancel} disabled={loading}>
            Annuler
            </Button>
            <Button
            className="flex-1"
            variant={danger ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
            loadingLabel={loadingLabel}
            >
            {confirmLabel}
            </Button>
        </div>
        </Modal>
    );
}