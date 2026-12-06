"use client";

import { RouteError } from "@/components/ui/RouteError";

export default function RappelError({ reset }: { reset: () => void }) {
    return <RouteError reset={reset} />;
}
