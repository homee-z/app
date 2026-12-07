import { request } from "@/lib/api/api.client";
import type { ChatMessage, MessageHistoryQuery } from "@/types/message-types";

export const MESSAGES_NAMESPACE = "/messages";
export const MESSAGE_MAX_LENGTH = 2000;
export const MESSAGE_HISTORY_MAX = 100;

const base = (householdId: string) => `/households/${householdId}/messages`;

export const listMessages = (householdId: string, { limit, before }: MessageHistoryQuery = {}) => {
    const params = new URLSearchParams();
    if (limit !== undefined) params.set("limit", String(limit));
    if (before) params.set("before", before);
    const query = params.size ? `?${params}` : "";
    return request<ChatMessage[]>(`${base(householdId)}${query}`);
};

// L'envoi passe par l'API : validation, limite anti-spam et erreurs HTTP claires.
// Le serveur diffuse ensuite le message à tout le foyer via le WebSocket (événement "newMessage").
export const sendMessage = (householdId: string, content: string) =>
    request<ChatMessage>(base(householdId), { method: "POST", body: JSON.stringify({ content }) });
