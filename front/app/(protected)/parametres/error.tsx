"use client";

import { RouteError } from "@/components/ui/RouteError";

export default function ParametreError({ reset }: { reset: () => void }) {
    return <RouteError reset={reset} />;
}
