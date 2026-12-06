import type { TaskStatus } from "@/hooks/useFilters";

export const STATUS_LABEL: Record<TaskStatus, string> = {
    todo: "À faire",
    inProgress: "En cours",
    done: "Terminée",
    late: "En retard",
};

export const STATUS_CHIP_LABEL: Record<TaskStatus, string> = {
    todo: "À faire",
    inProgress: "En cours",
    done: "Terminées",
    late: "En retard",
};