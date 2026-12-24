import { toCents } from "@/lib/utils/currency";
import type { ActionStatus, BudgetProposalPayload } from "@/types/database";

/**
 * State machine persetujuan aksi Agent sesuai ARCHITECTURE.md Bagian 5.
 * Transisi status wajib eksplisit: pending -> approved -> executed | failed,
 * atau pending -> rejected | cancelled.
 */
export const VALID_TRANSITIONS: Record<ActionStatus, readonly ActionStatus[]> =
  {
    pending: ["approved", "rejected", "cancelled"],
    approved: ["executed", "failed"],
    failed: ["approved"],
    executed: [],
    rejected: [],
    cancelled: [],
  };

export function canTransitionActionStatus(
  from: ActionStatus,
  to: ActionStatus
): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}

export const STALE_PROPOSAL_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface StaleCheckResult {
  stale: boolean;
  reason?: string;
}

/**
 * Memeriksa apakah proposal budget sudah usang sebelum dieksekusi:
 * 1. Usia proposal lebih dari 7 hari.
 * 2. Ada kategori pengeluaran di proposal yang sudah dihapus.
 * 3. Nilai budget saat ini di database berbeda dari snapshot `current_limit` proposal.
 */
export function isProposalStale(params: {
  payload: BudgetProposalPayload;
  createdAt: string;
  currentBudgetsByCategory: Map<string, number>;
  validExpenseCategoryIds: Set<string>;
  now?: number;
}): StaleCheckResult {
  const nowMs = params.now ?? Date.now();
  const createdMs = Date.parse(params.createdAt);

  if (Number.isFinite(createdMs) && nowMs - createdMs > STALE_PROPOSAL_MAX_AGE_MS) {
    return {
      stale: true,
      reason:
        "Proposal sudah berusia lebih dari 7 hari dan dianggap usang. Silakan susun ulang proposal agar sesuai data terbaru.",
    };
  }

  for (const item of params.payload.items) {
    if (!params.validExpenseCategoryIds.has(item.category_id)) {
      return {
        stale: true,
        reason: `Kategori "${item.category_name}" sudah tidak tersedia atau bukan kategori pengeluaran. Silakan susun ulang proposal.`,
      };
    }

    const dbCurrentLimit = params.currentBudgetsByCategory.get(item.category_id) ?? 0;
    if (toCents(dbCurrentLimit) !== toCents(item.current_limit)) {
      return {
        stale: true,
        reason: `Batas budget "${item.category_name}" sudah berubah sejak proposal dibuat. Silakan susun ulang proposal berdasarkan data terbaru.`,
      };
    }
  }

  return { stale: false };
}
