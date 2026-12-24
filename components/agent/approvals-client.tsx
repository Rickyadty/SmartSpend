"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { AlertCircle, MessageSquareText } from "lucide-react";
import type { ActionStatus, AgentAction } from "@/types/database";
import { cn } from "@/lib/utils/cn";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  FadeIn,
  SOFT_EASE,
  SOFT_SPRING,
  StaggerItem,
  StaggerList,
} from "@/components/ui/motion";
import { ProposalCard } from "@/components/agent/proposal-card";

type FilterKey = "pending" | "all" | "executed" | "rejected" | "failed";

const FILTER_TABS: Array<{ key: FilterKey; label: string }> = [
  { key: "pending", label: "Menunggu" },
  { key: "all", label: "Semua" },
  { key: "executed", label: "Diterapkan" },
  { key: "rejected", label: "Ditolak" },
  { key: "failed", label: "Gagal" },
];

function matchesFilter(status: ActionStatus, filter: FilterKey): boolean {
  if (filter === "all") {
    return true;
  }
  return status === filter;
}

export interface ApprovalsClientProps {
  initialActions: AgentAction[];
}

export function ApprovalsClient({ initialActions }: ApprovalsClientProps) {
  const router = useRouter();
  const [actions, setActions] = React.useState<AgentAction[]>(initialActions);
  const [filter, setFilter] = React.useState<FilterKey>("pending");
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setFetchError(null);
    try {
      const response = await fetch("/api/agent/actions");
      const data = (await response.json().catch(() => ({}))) as {
        actions?: AgentAction[];
        error?: string;
      };
      if (!response.ok || !data.actions) {
        setFetchError(data.error ?? "Gagal memuat ulang daftar proposal.");
        return;
      }
      setActions(data.actions);
    } catch {
      setFetchError("Koneksi bermasalah saat memuat ulang daftar proposal.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleActionUpdated = (updated: AgentAction) => {
    setActions((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleRequestRevision = (action: AgentAction) => {
    router.push(`/assistant?revisi=${encodeURIComponent(action.id)}`);
  };

  const visibleActions = actions.filter((item) =>
    matchesFilter(item.status, filter)
  );

  return (
    <div className="space-y-6">
      <FadeIn y={10}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold leading-tight text-[var(--text)]">
              Persetujuan Proposal
            </h1>
            <p className="mt-1 text-[16px] text-[var(--text-muted)]">
              Tinjau, setujui, atau tolak usulan perubahan budget dari SmartSpend
              AI.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <motion.div
              whileHover={isRefreshing ? undefined : { y: -1 }}
              whileTap={isRefreshing ? undefined : { scale: 0.97 }}
              transition={SOFT_SPRING}
            >
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void handleRefresh()}
                disabled={isRefreshing}
              >
                {isRefreshing ? "Memuat..." : "Muat Ulang"}
              </Button>
            </motion.div>
            <motion.div
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={SOFT_SPRING}
            >
              <Link
                href="/assistant"
                className={buttonVariants({ variant: "primary", size: "sm" })}
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                Buka SmartSpend AI
              </Link>
            </motion.div>
          </div>
        </div>
      </FadeIn>

      {/* Filter tab status */}
      <FadeIn delay={0.08} y={10}>
        <LayoutGroup id="approvals-filter-tabs">
          <div
            role="tablist"
            aria-label="Filter status proposal"
            className="flex flex-wrap gap-2"
          >
            {FILTER_TABS.map((tab) => {
              const count = actions.filter((a) =>
                matchesFilter(a.status, tab.key)
              ).length;
              const active = filter === tab.key;
              return (
                <motion.button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  whileTap={{ scale: 0.97 }}
                  transition={SOFT_SPRING}
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    "relative min-h-11 rounded-[12px] border px-4 py-2 text-[14px] font-semibold transition-colors tabular-nums",
                    active
                      ? "border-transparent text-[var(--text)]"
                      : "neu-raised-sm border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="approvals-tab-active"
                      aria-hidden="true"
                      transition={SOFT_SPRING}
                      className="neu-inset pointer-events-none absolute inset-0 rounded-[12px] border border-[var(--text)]"
                    />
                  )}
                  <span className="relative z-10">
                    {tab.label} ({count})
                  </span>
                </motion.button>
              );
            })}
          </div>
        </LayoutGroup>
      </FadeIn>

      <AnimatePresence>
        {fetchError && (
          <motion.div
            key="approvals-fetch-error"
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: SOFT_EASE }}
            className="flex items-start gap-2.5 rounded-[12px] border border-[var(--danger)] bg-[#f2dadb] p-4 text-[14px] text-[var(--danger)]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{fetchError}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        animate={{ opacity: isRefreshing ? 0.65 : 1 }}
        transition={{ duration: 0.2, ease: SOFT_EASE }}
        aria-busy={isRefreshing}
      >
        {visibleActions.length === 0 ? (
          <motion.div
            key={`empty-${filter}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: SOFT_EASE }}
          >
            <Card>
              <CardContent className="neu-inset flex flex-col items-center justify-center gap-3 rounded-[12px] py-10 text-center">
                <p className="text-[16px] font-semibold text-[var(--text)]">
                  Belum ada proposal budget.
                </p>
                <p className="max-w-md text-[14px] text-[var(--text-muted)]">
                  {filter === "pending"
                    ? "Tidak ada proposal yang menunggu persetujuan saat ini. Minta SmartSpend AI untuk menganalisis pengeluaran dan menyusun rencana baru."
                    : "Belum ada catatan proposal pada filter status ini."}
                </p>
                <motion.div
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SOFT_SPRING}
                >
                  <Link
                    href="/assistant"
                    className={buttonVariants({ variant: "primary" })}
                  >
                    <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                    Buka SmartSpend AI
                  </Link>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key={`list-${filter}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: SOFT_EASE }}
          >
            <StaggerList
              className="space-y-4"
              delayChildren={0.03}
              staggerChildren={0.06}
            >
              {visibleActions.map((action) => (
                <StaggerItem key={action.id}>
                  <ProposalCard
                    action={action}
                    onActionUpdated={handleActionUpdated}
                    onRequestRevision={handleRequestRevision}
                  />
                </StaggerItem>
              ))}
            </StaggerList>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
