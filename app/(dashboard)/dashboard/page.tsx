import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentMonthValue } from "@/lib/utils/date";
import { getAuthenticatedUser } from "@/server/auth/session";
import { getDashboardSummary } from "@/server/services/dashboard";
import { getOrCreateUserProfile } from "@/server/services/profile";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard | SmartSpend",
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-10 w-56 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-28 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
        <div className="h-28 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
        <div className="h-28 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-[16px] bg-[#d4d8e5] lg:col-span-2" />
        <div className="h-72 animate-pulse rounded-[16px] bg-[#d4d8e5] lg:col-span-1" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk");
  }

  const profile = await getOrCreateUserProfile(user);
  const currentMonth = getCurrentMonthValue();
  const dashboard = await getDashboardSummary(user.id, currentMonth, {
    full_name: profile.full_name,
    monthly_allowance: profile.monthly_allowance,
  });

  return <DashboardClient initialData={dashboard} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
