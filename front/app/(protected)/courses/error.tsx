"use client";

import { RouteError } from "@/components/ui/RouteError";

export default function CoursesError({ reset }: { reset: () => void }) {
    return <RouteError reset={reset} />;
}
