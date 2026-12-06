"use client";

import { RouteError } from "@/components/ui/RouteError";

export default function ChatError({ reset }: { reset: () => void }) {
    return <RouteError reset={reset} />;
}
