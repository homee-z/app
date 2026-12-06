"use client";

import { useCallback, useEffect, useState } from "react";
import { request } from "@/lib/api/api.client";
import { frenchError } from "@/lib/errors";

type WithId = { id: number | string };

type UseCRUDOptions = {
    enabled?: boolean;
};

export function useCRUD<T extends WithId, TInput = Partial<T>>(
    path: string,
    { enabled = true }: UseCRUDOptions = {},
) {
    const [items, setItems] = useState<T[]>([]);
    const [isLoading, setIsLoading] = useState(enabled);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();

        async function load() {
            setIsLoading(true);
            setError(null);
            try {
                const data = await request<T[]>(path, { signal: controller.signal });
                setItems(data ?? []);
            } catch (err) {
                if (controller.signal.aborted) return;
                setError(frenchError(err));
            } finally {
                if (!controller.signal.aborted) setIsLoading(false);
            }
        }

        load();
        return () => controller.abort();
    }, [path, enabled, reloadKey]);

    const refetch = useCallback(() => setReloadKey((k) => k + 1), []);

    const create = useCallback(async (input: TInput): Promise<T> => {
        const created = await request<T>(path, {
            method: "POST",
            body: JSON.stringify(input),
        });
        setItems((prev) => [...prev, created]);
        return created;
    }, [path]);

    const update = useCallback(async (id: T["id"], input: Partial<TInput>): Promise<T> => {
        const updated = await request<T>(`${path}/${id}`, {
            method: "PATCH",
            body: JSON.stringify(input),
        });
        setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return updated;
    }, [path]);

    const remove = useCallback(async (id: T["id"]): Promise<void> => {
        await request<void>(`${path}/${id}`, { method: "DELETE" });
        setItems((prev) => prev.filter((item) => item.id !== id));
    }, [path]);

    return { items, isLoading, error, refetch, create, update, remove };
}
