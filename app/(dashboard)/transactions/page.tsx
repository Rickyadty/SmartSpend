import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentMonthValue, getMonthDateRange } from "@/lib/utils/date";
import { getAuthenticatedUser } from "@/server/auth/session";
import { listUserCategories } from "@/server/services/categories";
import { listUserTransactions } from "@/server/services/transactions";
import { TransactionsClient } from "@/components/transactions/transactions-client";

export const metadata: Metadata = {
  title: "Transaksi | SmartSpend",
};

function TransactionsPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-10 w-56 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
        <div className="h-24 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
        <div className="h-24 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
      </div>
      <div className="h-20 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
      <div className="h-64 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
    </div>
  );
}

async function TransactionsContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk");
  }

  const currentMonth = getCurrentMonthValue();
  const range = getMonthDateRange(currentMonth);

  const [categories, transactionData] = await Promise.all([
    listUserCategories(user.id),
    listUserTransactions(user.id, range ?? undefined),
  ]);

  return (
    <TransactionsClient
      initialTransactions={transactionData.transactions}
      initialSummary={transactionData.summary}
      initialCategories={categories}
      initialMonth={currentMonth}
    />
  );
}

export default function TransactionsPage() {
  return (
    <Suspense fallback={<TransactionsPageSkeleton />}>
      <TransactionsContent />
    </Suspense>
  );
}
