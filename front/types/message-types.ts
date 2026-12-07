export interface ChatMessage {
    id: string;
    householdId: string;
    authorId: string;
    content: string;
    createdAt: string;
}

export type MessageHistoryQuery = {
    limit?: number;
    before?: string;
};
