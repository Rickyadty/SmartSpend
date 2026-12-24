"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Plus,
} from "lucide-react";
import type {
  BudgetOverviewSummary,
  BudgetUsageItem,
} from "@/lib/finance/budget-calculations";
import { formatRupiah } from "@/lib/utils/currency";
import { formatBulanIndonesia } from "@/lib/utils/date";
import type { Category } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FadeIn,
  SOFT_EASE,
  SOFT_SPRING,
  StaggerItem,
  StaggerList,
} from "@/components/ui/motion";
import { BudgetFormDialog } from "@/components/budgets/budget-form-dialog";
import { BudgetProgressItem } from "@/components/budgets/budget-progress-item";
import { DeleteBudgetDialog } from "@/components/budgets/delete-budget-dialog";

export interface BudgetsClientProps {
  initialItems: BudgetUsageItem[];
  initialSummary: BudgetOverviewSummary;
  expenseCategories: Category[];
  initialPeriod: string;
}

export function BudgetsClient({
  initialItems,
  initialSummary,
  expenseCategories,
  initialPeriod,
}: BudgetsClientProps) {
  const [items, setItems] = React.useState<BudgetUsageItem[]>(initialItems);
  const [summary, setSummary] =
    React.useState<BudgetOverviewSummary>(initialSummary);
  const [period, setPeriod] = React.useState<string>(initialPeriod);
  const [isLoading, setIsLoading] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingBudget, setEditingBudget] =
    React.useState<BudgetUsageItem | null>(null);
  const [deletingBudget, setDeletingBudget] =
    React.useState<BudgetUsageItem | null>(null);

  const hasMountedRef = React.useRef(false);

  const fetchBudgets = React.useCallback(async (targetPeriod: string) => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const qs = targetPeriod
        ? `?period=${encodeURIComponent(targetPeriod)}`
        : "";
      const response = await fetch(`/api/budgets${qs}`);
      const data = (await response.json().catch(() => ({}))) as {
        items?: BudgetUsageItem[];
        summary?: BudgetOverviewSummary;
        error?: string;
      };
      if (!response.ok || !data.items || !data.summary) {
        setFetchError(data.error ?? "Gagal memuat daftar budget.");
        return;
      }
      setItems(data.items);
      setSummary(data.summary);
    } catch {
      setFetchError("Koneksi bermasalah saat memuat daftar budget.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    void fetchBudgets(period);
  }, [period, fetchBudgets]);

  const handleSaved = (saved: BudgetUsageItem) => {
    const savedMonth = saved.period_start.slice(0, 7);
    if (period && savedMonth !== period && saved.period_end.slice(0, 7) !== period) {
      setPeriod(savedMonth);
      return;
    }
    void fetchBudgets(period);
  };

  const periodKey = period || "all";

  return (
    <div className="space-y-6">
      <FadeIn y={10}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold leading-tight text-[var(--text)]">
              Budget Kategori
            </h1>
            <p className="mt-1 text-[16px] text-[var(--text-muted)]">
              Periode: {period ? formatBulanIndonesia(period) : "Semua periode"}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label htmlFor="budget-period-filter">Pilih Bulan</Label>
              <Input
                id="budget-period-filter"
                type="month"
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
                className="w-44"
              />
            </div>
            <motion.div
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={SOFT_SPRING}
            >
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setEditingBudget(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
                Tambah Budget
              </Button>
            </motion.div>
          </div>
        </div>
      </FadeIn>

      {/* Ringkasan */}
      <motion.div
        animate={{ opacity: isLoading ? 0.6 : 1 }}
        transition={{ duration: 0.2, ease: SOFT_EASE }}
        aria-busy={isLoading}
      >
        <StaggerList
          className="grid gap-4 sm:grid-cols-3"
          delayChildren={0.04}
          staggerChildren={0.07}
        >
          <StaggerItem>
            <Card className="h-full">
              <CardHeader className="mb-1">
                <CardDescription>Total Batas Budget</CardDescription>
                <motion.div
                  key={`${periodKey}-${summary.totalLimit}`}
                  initial={{ opacity: 0.45, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: SOFT_EASE }}
                >
                  <CardTitle className="text-[24px] tabular-nums">
                    {formatRupiah(summary.totalLimit)}
                  </CardTitle>
                </motion.div>
              </CardHeader>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card className="h-full">
              <CardHeader className="mb-1">
                <CardDescription>Total Terpakai</CardDescription>
                <motion.div
                  key={`${periodKey}-${summary.totalSpent}`}
                  initial={{ opacity: 0.45, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: SOFT_EASE }}
                >
                  <CardTitle className="text-[24px] tabular-nums">
                    {formatRupiah(summary.totalSpent)}
                  </CardTitle>
                </motion.div>
              </CardHeader>
              <CardContent>
                <p className="text-[14px] text-[var(--text-muted)] tabular-nums">
                  {summary.overallUsagePercentage.toLocaleString("id-ID", {
                    maximumFractionDigits: 1,
                  })}
                  % dari total batas
                </p>
              </CardContent>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card className="h-full">
              <CardHeader className="mb-1">
                <CardDescription>Sisa Budget</CardDescription>
                <motion.div
                  key={`${periodKey}-${summary.totalRemaining}`}
                  initial={{ opacity: 0.45, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: SOFT_EASE }}
                >
                  <CardTitle
                    className={`text-[24px] tabular-nums ${
                      summary.totalRemaining < 0
                        ? "text-[var(--danger)]"
                        : "text-[var(--text)]"
                    }`}
                  >
                    {formatRupiah(summary.totalRemaining)}
                  </CardTitle>
                </motion.div>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {summary.safeCount} Aman
                </Badge>
                <Badge variant="warning">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {summary.warningCount} Hampir habis
                </Badge>
                <Badge variant="danger">
                  <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                  {summary.overCount} Terlewat
                </Badge>
              </CardContent>
            </Card>
          </StaggerItem>
        </StaggerList>
      </motion.div>

      {/* Daftar budget */}
      <FadeIn delay={0.14} y={14}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle>Daftar Budget</CardTitle>
            <span className="text-[14px] font-medium text-[var(--text-muted)] tabular-nums">
              {items.length} kategori
            </span>
          </CardHeader>

          <CardContent>
            <AnimatePresence>
              {fetchError && (
                <motion.div
                  key="budgets-fetch-error"
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: SOFT_EASE }}
                  className="flex flex-col gap-3 rounded-[12px] border border-[var(--danger)] bg-[#f2dadb] p-4 text-[14px] text-[var(--danger)] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className="mt-0.5 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{fetchError}</span>
                  </div>
                  <motion.div
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SOFT_SPRING}
                  >
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => void fetchBudgets(period)}
                    >
                      Coba Lagi
                    </Button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {isLoading ? (
              <motion.div
                key="budgets-loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="space-y-3"
                aria-busy="true"
              >
                <div className="h-28 animate-pulse rounded-[12px] bg-[#d4d8e5]" />
                <div className="h-28 animate-pulse rounded-[12px] bg-[#d4d8e5]" />
              </motion.div>
            ) : items.length === 0 ? (
              <motion.div
                key="budgets-empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: SOFT_EASE }}
                className="neu-inset flex flex-col items-center justify-center gap-3 rounded-[12px] py-10 text-center"
              >
                <p className="text-[16px] font-semibold text-[var(--text)]">
                  Belum ada budget untuk periode ini.
                </p>
                <p className="max-w-sm text-[14px] text-[var(--text-muted)]">
                  Tetapkan batas pengeluaran per kategori agar lebih mudah menjaga
                  uang saku sampai akhir bulan.
                </p>
                <motion.div
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SOFT_SPRING}
                >
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      setEditingBudget(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah Budget
                  </Button>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key={periodKey}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: SOFT_EASE }}
              >
                <StaggerList
                  className="grid gap-4"
                  delayChildren={0.03}
                  staggerChildren={0.05}
                >
                  {items.map((item) => (
                    <StaggerItem key={item.id}>
                      <BudgetProgressItem
                        item={item}
                        onEdit={(target) => {
                          setEditingBudget(target);
                          setFormOpen(true);
                        }}
                        onDelete={(target) => setDeletingBudget(target)}
                      />
                    </StaggerItem>
                  ))}
                </StaggerList>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </FadeIn>

      <BudgetFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingBudget(null);
        }}
        categories={expenseCategories}
        selectedMonth={period || initialPeriod}
        editingBudget={editingBudget}
        onSaved={handleSaved}
      />

      <DeleteBudgetDialog
        budget={deletingBudget}
        onClose={() => setDeletingBudget(null)}
        onDeleted={() => void fetchBudgets(period)}
      />
    </div>
  );
}
