"use client";

import { RouteError } from "@/components/ui/RouteError";

export default function RecetteError({ reset }: { reset: () => void }) {
    return <RouteError reset={reset} />;
}
