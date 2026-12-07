import type { Socket } from "socket.io-client";
import { connectRealtime, type RealtimeStatus } from "./realtime";

jest.mock("@/lib/api/api.client", () => ({ refreshSession: jest.fn() }));

class FakeSocket {
    active = true;
    listeners = new Map<string, ((...args: unknown[]) => void)[]>();
    emitted: [string, unknown][] = [];
    connect = jest.fn();
    disconnect = jest.fn();

    on(event: string, listener: (...args: unknown[]) => void) {
        this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
        return this;
    }

    emit(event: string, data: unknown) {
        this.emitted.push([event, data]);
        return this;
    }

    removeAllListeners() {
        this.listeners.clear();
        return this;
    }

    fire(event: string, ...args: unknown[]) {
        for (const listener of this.listeners.get(event) ?? []) listener(...args);
    }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(refresh = jest.fn(async () => true)) {
    const socket = new FakeSocket();
    const statuses: RealtimeStatus[] = [];
    const onEvent = jest.fn();
    const onReconnect = jest.fn();
    const close = connectRealtime({
        url: "http://api/messages",
        householdId: "h1",
        events: ["newMessage"],
        onEvent,
        onStatus: (status) => statuses.push(status),
        onReconnect,
        createSocket: () => socket as unknown as Socket,
        refresh,
    });
    return { socket, statuses, onEvent, onReconnect, refresh, close };
}

describe("connectRealtime", () => {
    it("joins the household on connect and forwards events", () => {
        const { socket, statuses, onEvent } = setup();

        expect(socket.connect).toHaveBeenCalledTimes(1);
        socket.fire("connect");
        socket.fire("newMessage", { id: "m1" });

        expect(socket.emitted).toEqual([["joinHousehold", { householdId: "h1" }]]);
        expect(statuses.at(-1)).toBe("connected");
        expect(onEvent).toHaveBeenCalledWith("newMessage", { id: "m1" });
    });

    it("calls onReconnect only after a rejoin, not on the first join", () => {
        const { socket, onReconnect } = setup();

        socket.fire("connect");
        socket.fire("joinedHousehold");
        expect(onReconnect).not.toHaveBeenCalled();

        socket.fire("disconnect", "transport close");
        socket.fire("connect");
        socket.fire("joinedHousehold");
        expect(onReconnect).toHaveBeenCalledTimes(1);
    });

    it("lets socket.io retry network errors by itself", async () => {
        const { socket, refresh, statuses } = setup();

        socket.fire("connect_error", new Error("xhr poll error"));
        await flush();

        expect(refresh).not.toHaveBeenCalled();
        expect(statuses.at(-1)).toBe("connecting");
    });

    it("refreshes the session once when the handshake is refused, then reconnects", async () => {
        const { socket, refresh } = setup();
        socket.active = false;

        socket.fire("connect_error", new Error("Authentification requise"));
        await flush();
        expect(refresh).toHaveBeenCalledTimes(1);
        expect(socket.connect).toHaveBeenCalledTimes(2);

        socket.fire("connect_error", new Error("Authentification requise"));
        await flush();
        expect(refresh).toHaveBeenCalledTimes(1);
        expect(socket.connect).toHaveBeenCalledTimes(2);
    });

    it("stops when the refresh fails", async () => {
        const { socket, statuses } = setup(jest.fn(async () => false));
        socket.active = false;

        socket.fire("connect_error", new Error("Authentification requise"));
        await flush();

        expect(socket.connect).toHaveBeenCalledTimes(1);
        expect(statuses.at(-1)).toBe("disconnected");
    });

    it("cleans up listeners and the connection on close", () => {
        const { socket, close, onEvent } = setup();

        close();
        socket.fire("newMessage", { id: "m1" });

        expect(socket.disconnect).toHaveBeenCalled();
        expect(onEvent).not.toHaveBeenCalled();
    });
});
