import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/server/auth/session";
import { listUserAgentActions } from "@/server/services/agent-actions";
import { ApprovalsClient } from "@/components/agent/approvals-client";

export const metadata: Metadata = {
  title: "Persetujuan Proposal | SmartSpend",
};

function ApprovalsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-10 w-64 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
      <div className="h-11 w-96 max-w-full animate-pulse rounded-[12px] bg-[#d4d8e5]" />
      <div className="h-56 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
    </div>
  );
}

async function ApprovalsContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk");
  }

  const actions = await listUserAgentActions(user.id);
  return <ApprovalsClient initialActions={actions} />;
}

export default function ApprovalsPage() {
  return (
    <Suspense fallback={<ApprovalsSkeleton />}>
      <ApprovalsContent />
    </Suspense>
  );
}
