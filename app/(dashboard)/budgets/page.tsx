import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentMonthValue } from "@/lib/utils/date";
import { getAuthenticatedUser } from "@/server/auth/session";
import { listUserBudgetsWithUsage } from "@/server/services/budgets";
import { listUserCategories } from "@/server/services/categories";
import { BudgetsClient } from "@/components/budgets/budgets-client";

export const metadata: Metadata = {
  title: "Budget Kategori | SmartSpend",
};

function BudgetsPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-10 w-56 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
        <div className="h-24 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
        <div className="h-24 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
      </div>
      <div className="h-64 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
    </div>
  );
}

async function BudgetsContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk");
  }

  const currentMonth = getCurrentMonthValue();
  const [expenseCategories, budgetData] = await Promise.all([
    listUserCategories(user.id, "expense"),
    listUserBudgetsWithUsage(user.id, currentMonth),
  ]);

  return (
    <BudgetsClient
      initialItems={budgetData.items}
      initialSummary={budgetData.summary}
      expenseCategories={expenseCategories}
      initialPeriod={currentMonth}
    />
  );
}

export default function BudgetsPage() {
  return (
    <Suspense fallback={<BudgetsPageSkeleton />}>
      <BudgetsContent />
    </Suspense>
  );
}
