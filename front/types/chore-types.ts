export type ChoreStatus = "todo" | "in_progress" | "done";

export interface ChoreReminder {
    remindAt: string;
    notifyBeforeMinutes: number;
}

export interface Chore {
    id: string;
    householdId: string;
    createdById: string;
    assignedToId: string;
    name: string;
    description: string;
    status: ChoreStatus;
    dueDate: string;
    tags: string[];
    reminder: ChoreReminder | null;
    createdAt: string;
}

export interface CreateChoreInput {
    name: string;
    description?: string;
    dueDate: string;
    assignedToId: string;
    tags?: string[];
    reminder?: ChoreReminder | null;
}

export type UpdateChoreInput = Partial<CreateChoreInput>;

export type ChoreChange =
    | { type: "created"; householdId: string; chore: Chore }
    | { type: "updated"; householdId: string; chore: Chore }
    | { type: "deleted"; householdId: string; choreId: string };
