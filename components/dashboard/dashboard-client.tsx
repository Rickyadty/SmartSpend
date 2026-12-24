"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Wallet,
} from "lucide-react";
import { formatRupiah, formatSignedRupiah } from "@/lib/utils/currency";
import {
  formatBulanIndonesia,
  formatTanggalIndonesia,
} from "@/lib/utils/date";
import type { DashboardData } from "@/server/services/dashboard";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { BudgetProgressItem } from "@/components/budgets/budget-progress-item";
import { ExpenseBreakdownChart } from "@/components/dashboard/expense-breakdown-chart";

export interface DashboardClientProps {
  initialData: DashboardData;
}

export function DashboardClient({ initialData }: DashboardClientProps) {
  const [data, setData] = React.useState<DashboardData>(initialData);
  const [period, setPeriod] = React.useState<string>(initialData.period);
  const [isLoading, setIsLoading] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);

  async function fetchDashboard(targetPeriod: string) {
    setIsLoading(true);
    setFetchError(null);
    try {
      const response = await fetch(
        `/api/dashboard?period=${encodeURIComponent(targetPeriod)}`
      );
      const json = (await response.json().catch(() => ({}))) as {
        dashboard?: DashboardData;
        error?: string;
      };
      if (!response.ok || !json.dashboard) {
        setFetchError(json.error ?? "Gagal memuat ringkasan dashboard.");
        return;
      }
      setData(json.dashboard);
    } catch {
      setFetchError("Koneksi bermasalah saat memuat dashboard.");
    } finally {
      setIsLoading(false);
    }
  }

  const handlePeriodChange = (nextPeriod: string) => {
    setPeriod(nextPeriod);
    if (nextPeriod) {
      void fetchDashboard(nextPeriod);
    }
  };

  const periodLabel = formatBulanIndonesia(data.period);
  const displayName = data.profile.full_name.trim() || "Mahasiswa";

  return (
    <div className="space-y-6">
      <FadeIn y={10}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold leading-tight text-[var(--text)]">
              Dashboard
            </h1>
            <p className="mt-1 text-[16px] text-[var(--text-muted)]">
              Halo, {displayName}. Patokan uang saku bulanan:{" "}
              <span className="font-semibold text-[var(--text)] tabular-nums">
                {formatRupiah(data.profile.monthly_allowance)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label htmlFor="dashboard-period">Periode</Label>
              <Input
                id="dashboard-period"
                type="month"
                value={period}
                onChange={(event) => handlePeriodChange(event.target.value)}
                className="w-44"
              />
            </div>
            <motion.div
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={SOFT_SPRING}
            >
              <Link
                href="/transactions?tambah=1"
                className={buttonVariants({ variant: "primary" })}
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
                Tambah Transaksi
              </Link>
            </motion.div>
          </div>
        </div>
      </FadeIn>

      <AnimatePresence>
        {fetchError && (
          <motion.div
            key="dashboard-fetch-error"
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
                onClick={() => void fetchDashboard(period)}
              >
                Coba Lagi
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tiga kartu ringkasan: di ponsel arus kas bersih tampil paling atas (DESIGN.md Bagian 4) */}
      <motion.div
        animate={{ opacity: isLoading ? 0.6 : 1 }}
        transition={{ duration: 0.2, ease: SOFT_EASE }}
        aria-busy={isLoading}
      >
        <StaggerList
          className="grid gap-4 md:grid-cols-3"
          delayChildren={0.04}
          staggerChildren={0.07}
        >
          <StaggerItem className="order-2 md:order-1">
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
              <CardContent className="space-y-1">
                <motion.p
                  key={`${data.period}-${data.summary.totalIncome}`}
                  initial={{ opacity: 0.45, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: SOFT_EASE }}
                  className="text-[28px] font-bold leading-tight text-[var(--text)] tabular-nums"
                >
                  {formatRupiah(data.summary.totalIncome)}
                </motion.p>
                <p className="text-[14px] text-[var(--text-muted)]">
                  {periodLabel}
                </p>
              </CardContent>
            </Card>
          </StaggerItem>

          <StaggerItem className="order-3 md:order-2">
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
              <CardContent className="space-y-1">
                <motion.p
                  key={`${data.period}-${data.summary.totalExpense}`}
                  initial={{ opacity: 0.45, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: SOFT_EASE }}
                  className="text-[28px] font-bold leading-tight text-[var(--text)] tabular-nums"
                >
                  {formatRupiah(data.summary.totalExpense)}
                </motion.p>
                <p className="text-[14px] text-[var(--text-muted)]">
                  {periodLabel}
                </p>
              </CardContent>
            </Card>
          </StaggerItem>

          <StaggerItem className="order-1 md:order-3">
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
              <CardContent className="space-y-1">
                <motion.p
                  key={`${data.period}-${data.summary.netCashFlow}`}
                  initial={{ opacity: 0.45, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: SOFT_EASE }}
                  className={`text-[28px] font-bold leading-tight tabular-nums ${
                    data.summary.netCashFlow < 0
                      ? "text-[var(--danger)]"
                      : "text-[var(--text)]"
                  }`}
                >
                  {formatRupiah(data.summary.netCashFlow)}
                </motion.p>
                <p className="text-[14px] text-[var(--text-muted)]">
                  {periodLabel}
                </p>
              </CardContent>
            </Card>
          </StaggerItem>
        </StaggerList>
      </motion.div>

      {/* Layout utama: Desktop 2/3 budget + grafik, 1/3 transaksi terbaru */}
      <motion.div
        animate={{ opacity: isLoading ? 0.65 : 1 }}
        transition={{ duration: 0.2, ease: SOFT_EASE }}
        className="grid gap-6 lg:grid-cols-3"
      >
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <FadeIn delay={0.14} y={14}>
            <Card>
              <CardHeader className="flex flex-wrap items-center justify-between gap-2 space-y-0">
                <CardTitle>Budget per Kategori</CardTitle>
                <motion.div
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SOFT_SPRING}
                >
                  <Link
                    href="/budgets"
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    Kelola Budget
                  </Link>
                </motion.div>
              </CardHeader>
              <CardContent>
                <motion.div
                  key={data.period}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: SOFT_EASE }}
                >
                  {data.budgets.items.length === 0 ? (
                    <div className="neu-inset flex flex-col items-center justify-center gap-3 rounded-[12px] p-6 text-center">
                      <p className="text-[15px] font-semibold text-[var(--text)]">
                        Belum ada budget untuk {periodLabel}.
                      </p>
                      <motion.div
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        transition={SOFT_SPRING}
                      >
                        <Link
                          href="/budgets"
                          className={buttonVariants({ variant: "primary", size: "sm" })}
                        >
                          Atur Budget
                        </Link>
                      </motion.div>
                    </div>
                  ) : (
                    <StaggerList
                      className="space-y-3"
                      delayChildren={0.03}
                      staggerChildren={0.05}
                    >
                      {data.budgets.items.map((item) => (
                        <StaggerItem key={item.id}>
                          <BudgetProgressItem item={item} />
                        </StaggerItem>
                      ))}
                    </StaggerList>
                  )}
                </motion.div>
              </CardContent>
            </Card>
          </FadeIn>

          <FadeIn delay={0.2} y={14}>
            <Card>
              <CardHeader>
                <CardTitle>Pengeluaran per Kategori</CardTitle>
                <CardDescription>
                  Distribusi pengeluaran tercatat pada {periodLabel}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <motion.div
                  key={data.period}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: SOFT_EASE }}
                >
                  <ExpenseBreakdownChart items={data.expenseBreakdown} />
                </motion.div>
              </CardContent>
            </Card>
          </FadeIn>
        </div>

        <div className="min-w-0 lg:col-span-1">
          <FadeIn delay={0.18} y={14}>
            <Card>
              <CardHeader className="flex flex-wrap items-center justify-between gap-2 space-y-0">
                <CardTitle>Transaksi Terbaru</CardTitle>
                <motion.div
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SOFT_SPRING}
                >
                  <Link
                    href="/transactions"
                    className={buttonVariants({ variant: "ghost", size: "sm" })}
                  >
                    Lihat Semua
                  </Link>
                </motion.div>
              </CardHeader>
              <CardContent>
                <motion.div
                  key={data.period}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: SOFT_EASE }}
                >
                  {data.recentTransactions.length === 0 ? (
                    <div className="neu-inset flex flex-col items-center justify-center gap-3 rounded-[12px] p-6 text-center">
                      <p className="text-[15px] font-semibold text-[var(--text)]">
                        Belum ada transaksi.
                      </p>
                      <motion.div
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        transition={SOFT_SPRING}
                      >
                        <Link
                          href="/transactions?tambah=1"
                          className={buttonVariants({ variant: "primary", size: "sm" })}
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          Tambah Transaksi
                        </Link>
                      </motion.div>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#cfd3e1]">
                      {data.recentTransactions.map((tx, index) => {
                        const isIncome = tx.type === "income";
                        return (
                          <motion.li
                            key={tx.id}
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              duration: 0.26,
                              delay: Math.min(index * 0.04, 0.24),
                              ease: SOFT_EASE,
                            }}
                            className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[15px] font-semibold text-[var(--text)]">
                                {tx.category_name}
                              </p>
                              <p className="truncate text-[13px] text-[var(--text-muted)]">
                                {tx.description ||
                                  (isIncome ? "Pemasukan" : "Pengeluaran")}
                              </p>
                              <p className="text-[12px] text-[var(--text-muted)]">
                                {formatTanggalIndonesia(tx.transaction_date)}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 text-[15px] font-bold tabular-nums ${
                                isIncome
                                  ? "text-[var(--success)]"
                                  : "text-[var(--danger)]"
                              }`}
                            >
                              {formatSignedRupiah(tx.amount, tx.type)}
                            </span>
                          </motion.li>
                        );
                      })}
                    </ul>
                  )}
                </motion.div>
              </CardContent>
            </Card>
          </FadeIn>
        </div>
      </motion.div>
    </div>
  );
}
