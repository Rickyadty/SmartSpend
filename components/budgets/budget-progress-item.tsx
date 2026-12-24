"use client";

import { motion } from "framer-motion";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Trash2,
} from "lucide-react";
import type {
  BudgetStatus,
  BudgetUsageItem,
} from "@/lib/finance/budget-calculations";
import { formatRupiah } from "@/lib/utils/currency";
import { formatTanggalIndonesia } from "@/lib/utils/date";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { SOFT_EASE, SOFT_SPRING } from "@/components/ui/motion";

const STATUS_CONFIG: Record<
  BudgetStatus,
  {
    label: string;
    badgeVariant: BadgeVariant;
    barColor: string;
    Icon: typeof CheckCircle2;
  }
> = {
  safe: {
    label: "Aman",
    badgeVariant: "success",
    barColor: "var(--accent)",
    Icon: CheckCircle2,
  },
  warning: {
    label: "Hampir habis",
    badgeVariant: "warning",
    barColor: "var(--warning)",
    Icon: AlertTriangle,
  },
  over: {
    label: "Terlewat",
    badgeVariant: "danger",
    barColor: "var(--danger)",
    Icon: AlertOctagon,
  },
};

export interface BudgetProgressItemProps {
  item: BudgetUsageItem;
  onEdit?: (item: BudgetUsageItem) => void;
  onDelete?: (item: BudgetUsageItem) => void;
}

export function BudgetProgressItem({
  item,
  onEdit,
  onDelete,
}: BudgetProgressItemProps) {
  const config = STATUS_CONFIG[item.status];
  const StatusIcon = config.Icon;
  const clampedWidth = Math.min(Math.max(item.usage_percentage, 0), 100);
  const isOver = item.remaining_amount < 0;

  return (
    <div className="space-y-2.5 rounded-[12px] p-4 neu-raised-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[16px] font-bold text-[var(--text)]">
            {item.category_name}
          </p>
          <p className="text-[13px] text-[var(--text-muted)]">
            {formatTanggalIndonesia(item.period_start)} s.d.{" "}
            {formatTanggalIndonesia(item.period_end)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={config.badgeVariant}>
            <StatusIcon className="h-4 w-4" aria-hidden="true" />
            {config.label}
          </Badge>

          {onEdit && (
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.94 }}
              transition={SOFT_SPRING}
              onClick={() => onEdit(item)}
              aria-label={`Ubah budget ${item.category_name}`}
              className="neu-raised-sm flex h-11 w-11 items-center justify-center rounded-[12px] text-[var(--text)] hover:bg-[#d8dbe8]"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </motion.button>
          )}

          {onDelete && (
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.94 }}
              transition={SOFT_SPRING}
              onClick={() => onDelete(item)}
              aria-label={`Hapus budget ${item.category_name}`}
              className="neu-raised-sm flex h-11 w-11 items-center justify-center rounded-[12px] text-[var(--danger)] hover:bg-[#ebd9dd]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </motion.button>
          )}
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`Pemakaian budget ${item.category_name}`}
        aria-valuenow={Math.round(item.usage_percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="neu-inset h-3 w-full overflow-hidden rounded-full"
      >
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${clampedWidth}%` }}
          transition={{ duration: 0.6, ease: SOFT_EASE }}
          style={{ backgroundColor: config.barColor }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
        <span className="font-medium text-[var(--text)] tabular-nums">
          {formatRupiah(item.spent_amount)} / {formatRupiah(item.limit_amount)} (
          {item.usage_percentage.toLocaleString("id-ID", {
            maximumFractionDigits: 1,
          })}
          %)
        </span>
        <span
          className={`font-semibold tabular-nums ${
            isOver ? "text-[var(--danger)]" : "text-[var(--text-muted)]"
          }`}
        >
          {isOver
            ? `Melebihi ${formatRupiah(Math.abs(item.remaining_amount))}`
            : `Sisa ${formatRupiah(item.remaining_amount)}`}
        </span>
      </div>
    </div>
  );
}
