"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Loader2 } from "lucide-react";
import type { BudgetUsageItem } from "@/lib/finance/budget-calculations";
import { formatRupiah } from "@/lib/utils/currency";
import { getMonthDateRange } from "@/lib/utils/date";
import {
  createBudgetSchema,
  type CreateBudgetInput,
} from "@/lib/validations/budget";
import type { Category } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SOFT_EASE, SOFT_SPRING } from "@/components/ui/motion";
import { Select } from "@/components/ui/select";

export interface BudgetFormDialogProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  selectedMonth: string;
  editingBudget: BudgetUsageItem | null;
  onSaved: (budget: BudgetUsageItem, isEdit: boolean) => void;
}

export function BudgetFormDialog({
  open,
  onClose,
  categories,
  selectedMonth,
  editingBudget,
  onSaved,
}: BudgetFormDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const isEdit = Boolean(editingBudget);
  const defaultRange = getMonthDateRange(selectedMonth) ?? {
    startDate: "2026-12-01",
    endDate: "2026-12-31",
  };

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateBudgetInput>({
    resolver: zodResolver(createBudgetSchema),
    defaultValues: {
      category_id: categories[0]?.id ?? "",
      limit_amount: undefined as unknown as number,
      period_start: defaultRange.startDate,
      period_end: defaultRange.endDate,
    },
  });

  const handleClose = () => {
    setServerError(null);
    onClose();
  };

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const range = getMonthDateRange(selectedMonth) ?? {
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    };

    if (editingBudget) {
      reset({
        category_id: editingBudget.category_id,
        limit_amount: editingBudget.limit_amount,
        period_start: editingBudget.period_start,
        period_end: editingBudget.period_end,
      });
    } else {
      reset({
        category_id: categories[0]?.id ?? "",
        limit_amount: undefined as unknown as number,
        period_start: range.startDate,
        period_end: range.endDate,
      });
    }
  }, [open, editingBudget, categories, selectedMonth, reset]);

  const watchedLimit = useWatch({ control, name: "limit_amount" });
  const previewLimit =
    typeof watchedLimit === "number" &&
    Number.isFinite(watchedLimit) &&
    watchedLimit > 0
      ? formatRupiah(watchedLimit)
      : null;

  const onSubmit = async (values: CreateBudgetInput) => {
    setServerError(null);
    const url = editingBudget
      ? `/api/budgets/${editingBudget.id}`
      : "/api/budgets";
    const method = editingBudget ? "PATCH" : "POST";
    const payload = editingBudget
      ? {
          limit_amount: values.limit_amount,
          period_start: values.period_start,
          period_end: values.period_end,
        }
      : values;

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        budget?: BudgetUsageItem;
        error?: string;
      };

      if (!response.ok || !data.budget) {
        setServerError(
          data.error ?? "Gagal menyimpan budget. Silakan coba lagi."
        );
        return;
      }

      onSaved(data.budget, isEdit);
      handleClose();
    } catch {
      setServerError(
        "Koneksi bermasalah saat menyimpan budget. Silakan coba lagi."
      );
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={isEdit ? "Ubah Budget" : "Tambah Budget"}
      description={
        isEdit
          ? `Perbarui batas pengeluaran untuk ${editingBudget?.category_name}.`
          : "Tetapkan batas pengeluaran per kategori untuk periode tertentu."
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <AnimatePresence>
          {serverError && (
            <motion.div
              key="budget-form-server-error"
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: SOFT_EASE }}
              className="flex items-start gap-2.5 rounded-[12px] border border-[var(--danger)] bg-[#f2dadb] p-3 text-[14px] text-[var(--danger)]"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-1.5">
          <Label htmlFor="budget-category">Kategori Pengeluaran</Label>
          <Select
            id="budget-category"
            disabled={isEdit}
            aria-invalid={Boolean(errors.category_id)}
            aria-describedby={
              errors.category_id ? "budget-category-error" : undefined
            }
            {...register("category_id")}
          >
            {categories.length === 0 ? (
              <option value="">Belum ada kategori pengeluaran</option>
            ) : (
              categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))
            )}
          </Select>
          <AnimatePresence>
            {errors.category_id && (
              <motion.p
                key="budget-category-error"
                id="budget-category-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--danger)]"
              >
                {errors.category_id.message}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="budget-limit">Batas Budget (Rp)</Label>
          <Input
            id="budget-limit"
            type="number"
            inputMode="numeric"
            min={1}
            step={1000}
            placeholder="Contoh: 600000"
            className="tabular-nums"
            aria-invalid={Boolean(errors.limit_amount)}
            aria-describedby={
              errors.limit_amount ? "budget-limit-error" : "budget-limit-help"
            }
            {...register("limit_amount", { valueAsNumber: true })}
          />
          <AnimatePresence>
            {previewLimit && (
              <motion.p
                key={previewLimit}
                id="budget-limit-help"
                initial={{ opacity: 0.65, y: 2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--text-muted)] tabular-nums"
              >
                Pratinjau: {previewLimit}
              </motion.p>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {errors.limit_amount && (
              <motion.p
                key="budget-limit-error"
                id="budget-limit-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--danger)]"
              >
                {errors.limit_amount.message}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="budget-start">Tanggal Mulai</Label>
            <Input
              id="budget-start"
              type="date"
              aria-invalid={Boolean(errors.period_start)}
              aria-describedby={
                errors.period_start ? "budget-start-error" : undefined
              }
              {...register("period_start")}
            />
            <AnimatePresence>
              {errors.period_start && (
                <motion.p
                  key="budget-start-error"
                  id="budget-start-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: SOFT_EASE }}
                  className="text-[14px] font-medium text-[var(--danger)]"
                >
                  {errors.period_start.message}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="budget-end">Tanggal Selesai</Label>
            <Input
              id="budget-end"
              type="date"
              aria-invalid={Boolean(errors.period_end)}
              aria-describedby={
                errors.period_end ? "budget-end-error" : undefined
              }
              {...register("period_end")}
            />
            <AnimatePresence>
              {errors.period_end && (
                <motion.p
                  key="budget-end-error"
                  id="budget-end-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: SOFT_EASE }}
                  className="text-[14px] font-medium text-[var(--danger)]"
                >
                  {errors.period_end.message}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <motion.div
            whileHover={isSubmitting ? undefined : { y: -1 }}
            whileTap={isSubmitting ? undefined : { scale: 0.97 }}
            transition={SOFT_SPRING}
          >
            <Button type="button" variant="secondary" onClick={handleClose}>
              Batal
            </Button>
          </motion.div>
          <motion.div
            whileHover={isSubmitting ? undefined : { y: -1 }}
            whileTap={isSubmitting ? undefined : { scale: 0.97 }}
            transition={SOFT_SPRING}
          >
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Menyimpan...
                </>
              ) : isEdit ? (
                "Simpan Perubahan"
              ) : (
                "Simpan Budget"
              )}
            </Button>
          </motion.div>
        </div>
      </form>
    </Dialog>
  );
}
