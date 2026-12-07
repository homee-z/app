import { io, type Socket } from "socket.io-client";
import { refreshSession } from "@/lib/api/api.client";

export type RealtimeStatus = "connecting" | "connected" | "disconnected";
export type RealtimeHandlers = Record<string, (data: unknown) => void>;

type ConnectOptions = {
    url: string;
    householdId: string;
    events: string[];
    onEvent: (type: string, data: unknown) => void;
    onStatus: (status: RealtimeStatus) => void;
    onReconnect: () => void;
    createSocket?: (url: string) => Socket;
    refresh?: () => Promise<boolean>;
};

const defaultSocket = (url: string) => io(url, { withCredentials: true, autoConnect: false });

// Connexion au namespace, entrée dans la salle du foyer, et reprise automatique :
// - coupure réseau : socket.io se reconnecte seul, on rejoint à nouveau la salle ;
// - jeton expiré (refus au handshake) ou session coupée par le serveur : on rafraîchit
//   la session une fois, puis on se reconnecte. Si le refresh échoue, on s'arrête.
// Après une reconnexion, onReconnect permet de recharger les messages manqués.
export function connectRealtime({
    url,
    householdId,
    events,
    onEvent,
    onStatus,
    onReconnect,
    createSocket = defaultSocket,
    refresh = refreshSession,
}: ConnectOptions): () => void {
    const socket = createSocket(url);
    let closed = false;
    let joinedOnce = false;
    let refreshedSinceConnect = false;

    const retryAfterRefresh = async () => {
        if (refreshedSinceConnect) {
            onStatus("disconnected");
            return;
        }
        refreshedSinceConnect = true;
        const ok = await refresh().catch(() => false);
        if (closed) return;
        if (ok) {
            onStatus("connecting");
            socket.connect();
        } else {
            onStatus("disconnected");
        }
    };

    socket.on("connect", () => {
        refreshedSinceConnect = false;
        onStatus("connected");
        socket.emit("joinHousehold", { householdId });
    });

    socket.on("joinedHousehold", () => {
        if (joinedOnce) onReconnect();
        joinedOnce = true;
    });

    socket.on("connect_error", () => {
        if (closed) return;
        // active = true : erreur réseau, socket.io réessaie seul.
        if (socket.active) {
            onStatus("connecting");
            return;
        }
        void retryAfterRefresh();
    });

    socket.on("disconnect", (reason) => {
        if (closed) return;
        if (reason === "io server disconnect") {
            void retryAfterRefresh();
            return;
        }
        onStatus(socket.active ? "connecting" : "disconnected");
    });

    for (const type of events) {
        socket.on(type, (data: unknown) => onEvent(type, data));
    }

    onStatus("connecting");
    socket.connect();

    return () => {
        closed = true;
        socket.removeAllListeners();
        socket.disconnect();
    };
}
