"use client";

import { RouteError } from "@/components/ui/RouteError";

export default function BudgetError({ reset }: { reset: () => void }) {
    return <RouteError reset={reset} />;
}
