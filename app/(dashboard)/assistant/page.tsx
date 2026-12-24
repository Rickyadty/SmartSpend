import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { uuidSchema } from "@/lib/validations/transaction";
import { getAuthenticatedUser } from "@/server/auth/session";
import {
  getUserAgentActionById,
  listUserAgentActions,
} from "@/server/services/agent-actions";
import { AssistantClient } from "@/components/agent/assistant-client";

export const metadata: Metadata = {
  title: "SmartSpend AI | SmartSpend",
};

function AssistantSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-10 w-56 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
      <div className="h-28 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
      <div className="h-44 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
    </div>
  );
}

async function AssistantContent({
  searchParams,
}: {
  searchParams: Promise<{ revisi?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk");
  }

  const sp = await searchParams;
  const rawRevisionId = typeof sp.revisi === "string" ? sp.revisi.trim() : "";
  const validRevisionId = uuidSchema.safeParse(rawRevisionId).success
    ? rawRevisionId
    : "";

  const [pendingActions, revisionAction] = await Promise.all([
    listUserAgentActions(user.id, "pending"),
    validRevisionId
      ? getUserAgentActionById(user.id, validRevisionId)
      : Promise.resolve(null),
  ]);

  const initialPrompt = revisionAction
    ? `Tolong revisi proposal budget untuk periode ${revisionAction.payload.period_start} s.d. ${revisionAction.payload.period_end}. Sesuaikan kembali batas kategori agar lebih realistis.`
    : "";

  return (
    <AssistantClient
      initialPendingActions={pendingActions}
      initialPrompt={initialPrompt}
    />
  );
}

export default function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ revisi?: string }>;
}) {
  return (
    <Suspense fallback={<AssistantSkeleton />}>
      <AssistantContent searchParams={searchParams} />
    </Suspense>
  );
}
