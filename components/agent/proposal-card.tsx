"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { formatRupiah, fromCents, toCents } from "@/lib/utils/currency";
import { formatTanggalIndonesia } from "@/lib/utils/date";
import type { ActionStatus, AgentAction } from "@/types/database";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SOFT_EASE, SOFT_SPRING } from "@/components/ui/motion";

const STATUS_META: Record<
  ActionStatus,
  { label: string; variant: BadgeVariant; Icon: typeof Clock }
> = {
  pending: {
    label: "Menunggu persetujuan",
    variant: "pending",
    Icon: Clock,
  },
  approved: {
    label: "Disetujui",
    variant: "pending",
    Icon: ShieldCheck,
  },
  executed: {
    label: "Diterapkan",
    variant: "success",
    Icon: CheckCircle2,
  },
  rejected: {
    label: "Ditolak",
    variant: "neutral",
    Icon: XCircle,
  },
  cancelled: {
    label: "Dibatalkan",
    variant: "neutral",
    Icon: XCircle,
  },
  failed: {
    label: "Gagal",
    variant: "danger",
    Icon: AlertCircle,
  },
};

function formatDateTimeId(iso: string | null): string | null {
  if (!iso) {
    return null;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export interface ProposalCardProps {
  action: AgentAction;
  onActionUpdated: (updated: AgentAction) => void;
  onRequestRevision?: (action: AgentAction) => void;
}

export function ProposalCard({
  action,
  onActionUpdated,
  onRequestRevision,
}: ProposalCardProps) {
  const [submitting, setSubmitting] = React.useState<
    "approve" | "reject" | null
  >(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isStaleBlocked, setIsStaleBlocked] = React.useState(false);

  const meta = STATUS_META[action.status];
  const StatusIcon = meta.Icon;

  let totalCurrentCents = 0;
  let totalProposedCents = 0;
  for (const item of action.payload.items) {
    totalCurrentCents += toCents(item.current_limit);
    totalProposedCents += toCents(item.proposed_limit);
  }
  const totalDiffCents = totalProposedCents - totalCurrentCents;

  const handleApprove = async () => {
    if (submitting || action.status !== "pending" || isStaleBlocked) {
      return;
    }
    setSubmitting("approve");
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/agent/actions/${action.id}/approve`, {
        method: "POST",
      });
      const data = (await response.json().catch(() => ({}))) as {
        action?: AgentAction;
        error?: string;
        code?: string;
      };

      if (!response.ok || !data.action) {
        if (data.code === "STALE_PROPOSAL") {
          setIsStaleBlocked(true);
        }
        setErrorMessage(
          data.error ?? "Gagal menerapkan proposal budget. Silakan coba lagi."
        );
        return;
      }

      onActionUpdated(data.action);
    } catch {
      setErrorMessage(
        "Koneksi bermasalah saat menyetujui proposal. Silakan coba lagi."
      );
    } finally {
      setSubmitting(null);
    }
  };

  const handleReject = async () => {
    if (submitting || action.status !== "pending") {
      return;
    }
    setSubmitting("reject");
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/agent/actions/${action.id}/reject`, {
        method: "POST",
      });
      const data = (await response.json().catch(() => ({}))) as {
        action?: AgentAction;
        error?: string;
      };

      if (!response.ok || !data.action) {
        setErrorMessage(
          data.error ?? "Gagal menolak proposal budget. Silakan coba lagi."
        );
        return;
      }

      onActionUpdated(data.action);
    } catch {
      setErrorMessage(
        "Koneksi bermasalah saat menolak proposal. Silakan coba lagi."
      );
    } finally {
      setSubmitting(null);
    }
  };

  const createdAtText = formatDateTimeId(action.created_at);
  const executedAtText = formatDateTimeId(action.executed_at);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: SOFT_EASE }}
    >
      <Card className="space-y-4">
        <CardHeader className="mb-0 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-[18px]">Proposal Perubahan Budget</CardTitle>
            {action.payload.period_start && action.payload.period_end && (
              <CardDescription>
                Periode:{" "}
                {formatTanggalIndonesia(action.payload.period_start)} s.d.{" "}
                {formatTanggalIndonesia(action.payload.period_end)}
              </CardDescription>
            )}
          </div>
          <motion.div
            key={action.status}
            initial={{ opacity: 0, scale: 0.94, y: 3 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.22, ease: SOFT_EASE }}
          >
            <Badge variant={meta.variant}>
              <StatusIcon className="h-4 w-4" aria-hidden="true" />
              {meta.label}
            </Badge>
          </motion.div>
        </CardHeader>

        <CardContent className="space-y-4">
          <p className="text-[15px] leading-relaxed text-[var(--text)]">
            {action.payload.summary}
          </p>

          {action.payload.assumptions && action.payload.assumptions.length > 0 && (
            <div className="neu-inset rounded-[12px] p-3 text-[14px]">
              <p className="mb-1 font-semibold text-[var(--text)]">Asumsi:</p>
              <ul className="list-inside list-disc space-y-0.5 text-[var(--text-muted)]">
                {action.payload.assumptions.map((assumption, idx) => (
                  <li key={idx}>{assumption}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Tabel sebelum -> sesudah */}
          <div className="overflow-x-auto rounded-[12px] border border-[#cfd3e1]">
            <table className="w-full min-w-[460px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="bg-[#d8dbe8] text-[var(--text)]">
                  <th scope="col" className="px-3 py-2.5 font-bold">
                    Kategori
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-bold">
                    Saat Ini
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-bold">
                    Usulan
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-bold">
                    Selisih
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#cfd3e1]">
                {action.payload.items.map((item) => {
                  const diffText =
                    item.difference > 0
                      ? `+${formatRupiah(item.difference)}`
                      : item.difference < 0
                        ? `-${formatRupiah(Math.abs(item.difference))}`
                        : "Rp0";
                  return (
                    <tr key={item.category_id}>
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-[var(--text)]">
                          {item.category_name}
                        </p>
                        {item.reason && (
                          <p className="text-[12px] text-[var(--text-muted)]">
                            {item.reason}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right text-[var(--text-muted)] tabular-nums">
                        {formatRupiah(item.current_limit)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-[var(--text)] tabular-nums">
                        {formatRupiah(item.proposed_limit)}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-semibold tabular-nums ${
                          item.difference > 0
                            ? "text-[var(--warning)]"
                            : item.difference < 0
                              ? "text-[var(--success)]"
                              : "text-[var(--text-muted)]"
                        }`}
                      >
                        {diffText}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#b5bacd] bg-[#dce0ec] font-bold">
                  <td className="px-3 py-2.5 text-[var(--text)]">Total</td>
                  <td className="px-3 py-2.5 text-right text-[var(--text-muted)] tabular-nums">
                    {formatRupiah(fromCents(totalCurrentCents))}
                  </td>
                  <td className="px-3 py-2.5 text-right text-[var(--text)] tabular-nums">
                    {formatRupiah(fromCents(totalProposedCents))}
                  </td>
                  <td className="px-3 py-2.5 text-right text-[var(--text)] tabular-nums">
                    {totalDiffCents > 0
                      ? `+${formatRupiah(fromCents(totalDiffCents))}`
                      : totalDiffCents < 0
                        ? `-${formatRupiah(fromCents(Math.abs(totalDiffCents)))}`
                        : "Rp0"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <AnimatePresence>
            {errorMessage && (
              <motion.div
                key="proposal-error-message"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className={`flex items-start gap-2.5 rounded-[12px] border p-3 text-[14px] ${
                  isStaleBlocked
                    ? "border-[var(--warning)] bg-[#f2e5ce] text-[var(--warning)]"
                    : "border-[var(--danger)] bg-[#f2dadb] text-[var(--danger)]"
                }`}
              >
                {isStaleBlocked ? (
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{errorMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {action.status === "failed" && action.error_message && (
              <motion.div
                key="proposal-failed-message"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="flex items-start gap-2.5 rounded-[12px] border border-[var(--danger)] bg-[#f2dadb] p-3 text-[14px] text-[var(--danger)]"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Alasan gagal: {action.error_message}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {action.status === "executed" && (
              <motion.div
                key="proposal-executed-message"
                role="status"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--success)] bg-[#d9ebe1] p-3 text-[14px] text-[var(--success)]"
              >
                <span className="font-semibold">
                  Perubahan budget berhasil diterapkan
                  {action.execution_result
                    ? ` (${action.execution_result.applied_count} kategori)`
                    : ""}
                  .
                </span>
                <Link
                  href="/budgets"
                  className="font-bold underline underline-offset-4"
                >
                  Lihat Budget Terbaru
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          {(createdAtText || executedAtText) && (
            <p className="text-[12px] text-[var(--text-muted)]">
              {createdAtText ? `Dibuat: ${createdAtText}` : ""}
              {createdAtText && executedAtText ? " · " : ""}
              {executedAtText ? `Diterapkan: ${executedAtText}` : ""}
            </p>
          )}
        </CardContent>

        <AnimatePresence>
          {action.status === "pending" && (
            <motion.div
              key="proposal-pending-footer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: SOFT_EASE }}
            >
              <CardFooter className="mt-0 flex-wrap gap-3 border-t border-[#cfd3e1] pt-4">
                <motion.div
                  key={isStaleBlocked ? "stale" : "actions"}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: SOFT_EASE }}
                  className="flex flex-wrap gap-3"
                >
                  {isStaleBlocked ? (
                    <motion.div
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SOFT_SPRING}
                    >
                      {onRequestRevision ? (
                        <Button
                          type="button"
                          variant="primary"
                          onClick={() => onRequestRevision(action)}
                        >
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          Susun Ulang Proposal
                        </Button>
                      ) : (
                        <Link
                          href={`/assistant?revisi=${action.id}`}
                          className={buttonVariants({ variant: "primary" })}
                        >
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          Susun Ulang Proposal
                        </Link>
                      )}
                    </motion.div>
                  ) : (
                    <>
                      <motion.div
                        whileHover={submitting !== null ? undefined : { y: -1 }}
                        whileTap={submitting !== null ? undefined : { scale: 0.97 }}
                        transition={SOFT_SPRING}
                      >
                        <Button
                          type="button"
                          variant="primary"
                          onClick={handleApprove}
                          disabled={submitting !== null}
                        >
                          {submitting === "approve" ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              Menerapkan...
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              Setujui
                            </>
                          )}
                        </Button>
                      </motion.div>

                      <motion.div
                        whileHover={submitting !== null ? undefined : { y: -1 }}
                        whileTap={submitting !== null ? undefined : { scale: 0.97 }}
                        transition={SOFT_SPRING}
                      >
                        <Button
                          type="button"
                          variant="danger"
                          onClick={handleReject}
                          disabled={submitting !== null}
                        >
                          {submitting === "reject" ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              Menolak...
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4" aria-hidden="true" />
                              Tolak
                            </>
                          )}
                        </Button>
                      </motion.div>

                      <motion.div
                        whileHover={submitting !== null ? undefined : { y: -1 }}
                        whileTap={submitting !== null ? undefined : { scale: 0.97 }}
                        transition={SOFT_SPRING}
                      >
                        {onRequestRevision ? (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => onRequestRevision(action)}
                            disabled={submitting !== null}
                          >
                            <RefreshCw className="h-4 w-4" aria-hidden="true" />
                            Minta Revisi
                          </Button>
                        ) : (
                          <Link
                            href={`/assistant?revisi=${action.id}`}
                            className={buttonVariants({ variant: "secondary" })}
                          >
                            <RefreshCw className="h-4 w-4" aria-hidden="true" />
                            Minta Revisi
                          </Link>
                        )}
                      </motion.div>
                    </>
                  )}
                </motion.div>
              </CardFooter>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}
