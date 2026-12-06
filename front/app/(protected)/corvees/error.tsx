"use client";

import { RouteError } from "@/components/ui/RouteError";

export default function CorveesError({ reset }: { reset: () => void }) {
    return <RouteError reset={reset} />;
}
