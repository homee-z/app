import { DashboardView } from "@/components/features/dashboard/DashboardView";
import { loadDashboard } from "@/lib/dashboard.server";
import { getMyHouseholds } from "@/lib/households";

export default async function DashboardPage() {
    const households = await getMyHouseholds().catch(() => []);
    const household = households.find((h) => h.isDefault && h.status === "active");
    const initial = household ? await loadDashboard(household.id, household.role === "guest") : null;

    return <DashboardView initial={initial} />;
}
