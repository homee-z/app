import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { UnauthorizedError } from "@/lib/errors";
import type { User } from "@/types/user.types";
import { AuthProvider } from "@/components/context/AuthProvider";
import { HouseholdProvider } from "@/components/context/HouseholdProvider";
import { Household } from "@/types/household-types";
import { getMyHouseholds } from "@/lib/households";
import { getMyAvatarUrl } from "@/lib/profile.server";
import { OfflineSyncBanner } from "@/components/ui/offline-sync-banner";
import { AppNav } from "@/components/navigation/AppNav";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let user: User | null = null;
  let household : Household[] = [];
  let avatarUrl: string | null = null;

  try {
    [user, household, avatarUrl] = await Promise.all([
      getCurrentUser(),
      getMyHouseholds(),
      getMyAvatarUrl(),
    ])

  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login");
    }
    throw error;
  }

  if (!user) {
    redirect("/login");
  }

  const defaultHousehold = household.find((household) =>(household.isDefault === true && household.status === 'active'));

  if (!defaultHousehold) {
    redirect("/foyer");
  }

  return (
    <AuthProvider user={user}>
      <HouseholdProvider household={defaultHousehold}>
        <div className="flex h-dvh flex-col">
          <OfflineSyncBanner />
          <AppNav avatarUrl={avatarUrl} />
          {/* Même fond (beige des maquettes) sur toutes les pages connectées. */}
          <div className="min-h-0 flex-1 overflow-y-auto bg-surface">{children}</div>
        </div>
      </HouseholdProvider>
    </AuthProvider>
  );
  
}
