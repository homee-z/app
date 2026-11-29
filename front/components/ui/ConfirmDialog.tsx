"use client";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

type ConfirmDialogProps = {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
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
                className={`flex size-[52px] items-center justify-center rounded-[26px] ${
                danger ? "bg-[#f7e6e6] text-[#b23a3a]" : "bg-[#f7e7dc] text-[#c1622a]"
                }`}
            >
                {icon}
            </span>
            ) : null
        }
        >
        <p className="text-[13.5px] font-normal leading-[20.93px] text-[#6b6459]">{message}</p>
        <div className="flex w-full gap-2.5">
            <Button className="flex-1" variant="outline" onClick={handleCancel} disabled={loading}>
            Annuler
            </Button>
            <Button
            className="flex-1"
            variant={danger ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
            >
            {confirmLabel}
            </Button>
        </div>
        </Modal>
    );
}