"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  RotateCcw,
  Tags,
  Trash2,
  Wallet,
} from "lucide-react";
import type { TransactionSummary } from "@/lib/finance/transaction-summary";
import { formatRupiah, formatSignedRupiah } from "@/lib/utils/currency";
import {
  formatBulanIndonesia,
  formatTanggalIndonesia,
  getMonthDateRange,
} from "@/lib/utils/date";
import type { Category, TransactionType } from "@/types/database";
import type { TransactionWithCategory } from "@/server/services/transactions";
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
import { Select } from "@/components/ui/select";
import { CategoryManagerDialog } from "@/components/transactions/category-manager-dialog";
import { DeleteTransactionDialog } from "@/components/transactions/delete-transaction-dialog";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";

export interface TransactionsClientProps {
  initialTransactions: TransactionWithCategory[];
  initialSummary: TransactionSummary;
  initialCategories: Category[];
  initialMonth: string;
}

export function TransactionsClient({
  initialTransactions,
  initialSummary,
  initialCategories,
  initialMonth,
}: TransactionsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [transactions, setTransactions] =
    React.useState<TransactionWithCategory[]>(initialTransactions);
  const [summary, setSummary] =
    React.useState<TransactionSummary>(initialSummary);
  const [categories, setCategories] =
    React.useState<Category[]>(initialCategories);

  const [monthFilter, setMonthFilter] = React.useState<string>(initialMonth);
  const [typeFilter, setTypeFilter] = React.useState<"" | TransactionType>("");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("");

  const [isLoading, setIsLoading] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTx, setEditingTx] =
    React.useState<TransactionWithCategory | null>(null);
  const [deletingTx, setDeletingTx] =
    React.useState<TransactionWithCategory | null>(null);
  const [categoryDialogOpen, setCategoryDialogOpen] = React.useState(false);

  const hasMountedRef = React.useRef(false);

  const fetchTransactions = React.useCallback(
    async (opts: {
      month: string;
      type: "" | TransactionType;
      categoryId: string;
    }) => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const params = new URLSearchParams();
        if (opts.month) {
          const range = getMonthDateRange(opts.month);
          if (range) {
            params.set("startDate", range.startDate);
            params.set("endDate", range.endDate);
          }
        }
        if (opts.type) {
          params.set("type", opts.type);
        }
        if (opts.categoryId) {
          params.set("categoryId", opts.categoryId);
        }

        const qs = params.toString();
        const response = await fetch(`/api/transactions${qs ? `?${qs}` : ""}`);
        const data = (await response.json().catch(() => ({}))) as {
          transactions?: TransactionWithCategory[];
          summary?: TransactionSummary;
          error?: string;
        };

        if (!response.ok || !data.transactions || !data.summary) {
          setFetchError(
            data.error ?? "Gagal memuat transaksi. Silakan coba lagi."
          );
          return;
        }

        setTransactions(data.transactions);
        setSummary(data.summary);
      } catch {
        setFetchError("Koneksi bermasalah saat memuat daftar transaksi.");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const wantsQuickAdd = searchParams.get("tambah") === "1";
  const isFormOpen = formOpen || wantsQuickAdd;
  const activeEditingTx = editingTx;

  // Refetch saat filter berubah (lewati render awal karena data sudah dimuat di server)
  React.useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    void fetchTransactions({
      month: monthFilter,
      type: typeFilter,
      categoryId: categoryFilter,
    });
  }, [monthFilter, typeFilter, categoryFilter, fetchTransactions]);

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingTx(null);
    if (wantsQuickAdd) {
      router.replace("/transactions");
    }
  };

  const handleSavedTransaction = (saved: TransactionWithCategory) => {
    const txMonth = saved.transaction_date.slice(0, 7);
    const shouldAdjustMonth = Boolean(monthFilter && monthFilter !== txMonth);
    const nextMonth = shouldAdjustMonth ? txMonth : monthFilter;

    if (shouldAdjustMonth) {
      setMonthFilter(nextMonth);
      return;
    }

    void fetchTransactions({
      month: nextMonth,
      type: typeFilter,
      categoryId: categoryFilter,
    });
  };

  const handleDeletedTransaction = () => {
    void fetchTransactions({
      month: monthFilter,
      type: typeFilter,
      categoryId: categoryFilter,
    });
  };

  const handleResetFilters = () => {
    setMonthFilter(initialMonth);
    setTypeFilter("");
    setCategoryFilter("");
  };

  const filterCategories = React.useMemo(() => {
    if (!typeFilter) {
      return categories;
    }
    return categories.filter((cat) => cat.type === typeFilter);
  }, [categories, typeFilter]);

  const periodLabel = monthFilter
    ? formatBulanIndonesia(monthFilter)
    : "Semua waktu";

  const hasCustomFilter =
    monthFilter !== initialMonth ||
    Boolean(typeFilter) ||
    Boolean(categoryFilter);

  const filterKey = `${monthFilter}|${typeFilter}|${categoryFilter}`;

  return (
    <div className="space-y-6">
      <FadeIn y={10}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold leading-tight text-[var(--text)]">
              Transaksi
            </h1>
            <p className="mt-1 text-[16px] text-[var(--text-muted)]">
              Periode: {periodLabel}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <motion.div
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={SOFT_SPRING}
            >
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCategoryDialogOpen(true)}
              >
                <Tags className="h-4 w-4" aria-hidden="true" />
                Kelola Kategori
              </Button>
            </motion.div>
            <motion.div
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={SOFT_SPRING}
            >
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setEditingTx(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
                Tambah Transaksi
              </Button>
            </motion.div>
          </div>
        </div>
      </FadeIn>

      {/* Ringkasan periode terpilih */}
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
              <CardHeader className="mb-1 flex flex-row items-center gap-2 space-y-0">
                <ArrowDownLeft
                  className="h-5 w-5 shrink-0 text-[var(--success)]"
                  aria-hidden="true"
                />
                <CardDescription className="font-semibold text-[var(--success)]">
                  Pemasukan
                </CardDescription>
              </CardHeader>
              <CardContent>
                <motion.p
                  key={`${filterKey}-${summary.totalIncome}`}
                  initial={{ opacity: 0.45, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: SOFT_EASE }}
                  className="text-[24px] font-bold text-[var(--text)] tabular-nums"
                >
                  {formatRupiah(summary.totalIncome)}
                </motion.p>
              </CardContent>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card className="h-full">
              <CardHeader className="mb-1 flex flex-row items-center gap-2 space-y-0">
                <ArrowUpRight
                  className="h-5 w-5 shrink-0 text-[var(--danger)]"
                  aria-hidden="true"
                />
                <CardDescription className="font-semibold text-[var(--danger)]">
                  Pengeluaran
                </CardDescription>
              </CardHeader>
              <CardContent>
                <motion.p
                  key={`${filterKey}-${summary.totalExpense}`}
                  initial={{ opacity: 0.45, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: SOFT_EASE }}
                  className="text-[24px] font-bold text-[var(--text)] tabular-nums"
                >
                  {formatRupiah(summary.totalExpense)}
                </motion.p>
              </CardContent>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card className="h-full">
              <CardHeader className="mb-1 flex flex-row items-center gap-2 space-y-0">
                <Wallet
                  className="h-5 w-5 shrink-0 text-[var(--text)]"
                  aria-hidden="true"
                />
                <CardDescription className="font-semibold text-[var(--text-muted)]">
                  Arus Kas Bersih
                </CardDescription>
              </CardHeader>
              <CardContent>
                <motion.p
                  key={`${filterKey}-${summary.netCashFlow}`}
                  initial={{ opacity: 0.45, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: SOFT_EASE }}
                  className={`text-[24px] font-bold tabular-nums ${
                    summary.netCashFlow < 0
                      ? "text-[var(--danger)]"
                      : "text-[var(--text)]"
                  }`}
                >
                  {formatRupiah(summary.netCashFlow)}
                </motion.p>
              </CardContent>
            </Card>
          </StaggerItem>
        </StaggerList>
      </motion.div>

      {/* Filter */}
      <FadeIn delay={0.12} y={12}>
        <Card>
          <div className="grid gap-4 md:grid-cols-[1.2fr_1fr_1.2fr_auto] md:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="filter-month">Bulan</Label>
              <div className="flex gap-2">
                <Input
                  id="filter-month"
                  type="month"
                  value={monthFilter}
                  onChange={(event) => setMonthFilter(event.target.value)}
                />
                <AnimatePresence>
                  {monthFilter && (
                    <motion.div
                      key="filter-month-all"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SOFT_SPRING}
                    >
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setMonthFilter("")}
                      >
                        Semua
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-type">Jenis</Label>
              <Select
                id="filter-type"
                value={typeFilter}
                onChange={(event) => {
                  const nextType = event.target.value as "" | TransactionType;
                  setTypeFilter(nextType);
                  if (
                    nextType &&
                    categoryFilter &&
                    !categories.some(
                      (c) => c.id === categoryFilter && c.type === nextType
                    )
                  ) {
                    setCategoryFilter("");
                  }
                }}
              >
                <option value="">Semua jenis</option>
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-category">Kategori</Label>
              <Select
                id="filter-category"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="">Semua kategori</option>
                {filterCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>

            <AnimatePresence>
              {hasCustomFilter && (
                <motion.div
                  key="filter-reset"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SOFT_SPRING}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResetFilters}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Reset
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Card>
      </FadeIn>

      {/* Daftar transaksi */}
      <FadeIn delay={0.18} y={14}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle>Daftar Transaksi</CardTitle>
            <span className="text-[14px] font-medium text-[var(--text-muted)] tabular-nums">
              {transactions.length} catatan
            </span>
          </CardHeader>

          <CardContent>
            <AnimatePresence>
              {fetchError && (
                <motion.div
                  key="tx-fetch-error"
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
                      onClick={() =>
                        void fetchTransactions({
                          month: monthFilter,
                          type: typeFilter,
                          categoryId: categoryFilter,
                        })
                      }
                    >
                      Coba Lagi
                    </Button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {isLoading ? (
              <motion.div
                key="tx-loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="space-y-3"
                aria-busy="true"
              >
                <div className="h-16 animate-pulse rounded-[12px] bg-[#d4d8e5]" />
                <div className="h-16 animate-pulse rounded-[12px] bg-[#d4d8e5]" />
                <div className="h-16 animate-pulse rounded-[12px] bg-[#d4d8e5]" />
              </motion.div>
            ) : transactions.length === 0 ? (
              <motion.div
                key="tx-empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: SOFT_EASE }}
                className="flex flex-col items-center justify-center gap-3 rounded-[12px] py-10 text-center neu-inset"
              >
                <p className="text-[16px] font-semibold text-[var(--text)]">
                  Belum ada transaksi.
                </p>
                <p className="max-w-sm text-[14px] text-[var(--text-muted)]">
                  Mulai catat uang saku atau pengeluaran harian Anda untuk melihat
                  ringkasan di sini.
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
                      setEditingTx(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah Transaksi
                  </Button>
                </motion.div>
              </motion.div>
            ) : (
              <motion.ul
                key={filterKey}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.22, ease: SOFT_EASE }}
                className="divide-y divide-[#cfd3e1]"
              >
                {transactions.map((tx, index) => {
                  const isIncome = tx.type === "income";
                  return (
                    <motion.li
                      key={tx.id}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.24,
                        delay: Math.min(index * 0.035, 0.25),
                        ease: SOFT_EASE,
                      }}
                      className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          className={`neu-inset mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${
                            isIncome
                              ? "text-[var(--success)]"
                              : "text-[var(--danger)]"
                          }`}
                          aria-hidden="true"
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="h-5 w-5" />
                          ) : (
                            <ArrowUpRight className="h-5 w-5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[16px] font-semibold text-[var(--text)]">
                            {tx.category_name}
                          </p>
                          <p className="truncate text-[14px] text-[var(--text-muted)]">
                            {tx.description ||
                              (isIncome ? "Pemasukan" : "Pengeluaran")}
                          </p>
                          <p className="text-[13px] text-[var(--text-muted)]">
                            {formatTanggalIndonesia(tx.transaction_date)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span
                          className={`text-[16px] font-bold tabular-nums ${
                            isIncome
                              ? "text-[var(--success)]"
                              : "text-[var(--danger)]"
                          }`}
                        >
                          {formatSignedRupiah(tx.amount, tx.type)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <motion.button
                            type="button"
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.94 }}
                            transition={SOFT_SPRING}
                            onClick={() => {
                              setEditingTx(tx);
                              setFormOpen(true);
                            }}
                            aria-label={`Ubah transaksi ${tx.category_name}`}
                            className="neu-raised-sm flex h-11 w-11 items-center justify-center rounded-[12px] text-[var(--text)] hover:bg-[#d8dbe8]"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </motion.button>
                          <motion.button
                            type="button"
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.94 }}
                            transition={SOFT_SPRING}
                            onClick={() => setDeletingTx(tx)}
                            aria-label={`Hapus transaksi ${tx.category_name}`}
                            className="neu-raised-sm flex h-11 w-11 items-center justify-center rounded-[12px] text-[var(--danger)] hover:bg-[#ebd9dd]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </motion.button>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </motion.ul>
            )}
          </CardContent>
        </Card>
      </FadeIn>

      <TransactionFormDialog
        open={isFormOpen}
        onClose={handleCloseForm}
        categories={categories}
        editingTransaction={activeEditingTx}
        onSaved={handleSavedTransaction}
      />

      <DeleteTransactionDialog
        transaction={deletingTx}
        onClose={() => setDeletingTx(null)}
        onDeleted={handleDeletedTransaction}
      />

      <CategoryManagerDialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        categories={categories}
        onCategoriesChange={setCategories}
      />
    </div>
  );
}
