"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatRupiah } from "@/lib/utils/currency";
import { getTodayIsoDate } from "@/lib/utils/date";
import {
  transactionSchema,
  type TransactionInput,
} from "@/lib/validations/transaction";
import type { Category, TransactionType } from "@/types/database";
import type { TransactionWithCategory } from "@/server/services/transactions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SOFT_EASE, SOFT_SPRING } from "@/components/ui/motion";
import { Select } from "@/components/ui/select";

export interface TransactionFormDialogProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  editingTransaction: TransactionWithCategory | null;
  onSaved: (saved: TransactionWithCategory, isEdit: boolean) => void;
}

function getDefaultCategoryId(
  categories: Category[],
  type: TransactionType
): string {
  return categories.find((cat) => cat.type === type)?.id ?? "";
}

export function TransactionFormDialog({
  open,
  onClose,
  categories,
  editingTransaction,
  onSaved,
}: TransactionFormDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const isEdit = Boolean(editingTransaction);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<TransactionInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: "expense",
      category_id: getDefaultCategoryId(categories, "expense"),
      amount: undefined as unknown as number,
      description: "",
      transaction_date: "",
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
    if (editingTransaction) {
      reset({
        type: editingTransaction.type,
        category_id: editingTransaction.category_id,
        amount: editingTransaction.amount,
        description: editingTransaction.description,
        transaction_date: editingTransaction.transaction_date,
      });
    } else {
      reset({
        type: "expense",
        category_id: getDefaultCategoryId(categories, "expense"),
        amount: undefined as unknown as number,
        description: "",
        transaction_date: getTodayIsoDate(),
      });
    }
  }, [open, editingTransaction, categories, reset]);

  const selectedType = useWatch({ control, name: "type" }) ?? "expense";
  const selectedCategoryId = useWatch({ control, name: "category_id" }) ?? "";
  const watchedAmount = useWatch({ control, name: "amount" });

  const filteredCategories = React.useMemo(
    () => categories.filter((cat) => cat.type === selectedType),
    [categories, selectedType]
  );

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const stillValid = filteredCategories.some(
      (cat) => cat.id === selectedCategoryId
    );
    if (!stillValid) {
      setValue("category_id", filteredCategories[0]?.id ?? "", {
        shouldValidate: false,
      });
    }
  }, [open, filteredCategories, selectedCategoryId, setValue]);

  const previewAmount =
    typeof watchedAmount === "number" &&
    Number.isFinite(watchedAmount) &&
    watchedAmount > 0
      ? formatRupiah(watchedAmount)
      : null;

  const handleSelectType = (nextType: TransactionType) => {
    if (nextType === selectedType) {
      return;
    }
    setValue("type", nextType, { shouldValidate: false });
    const nextFirstCategory = getDefaultCategoryId(categories, nextType);
    setValue("category_id", nextFirstCategory, { shouldValidate: false });
  };

  const onSubmit = async (values: TransactionInput) => {
    setServerError(null);
    const url = editingTransaction
      ? `/api/transactions/${editingTransaction.id}`
      : "/api/transactions";
    const method = editingTransaction ? "PATCH" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = (await response.json().catch(() => ({}))) as {
        transaction?: TransactionWithCategory;
        error?: string;
      };

      if (!response.ok || !data.transaction) {
        setServerError(
          data.error ?? "Gagal menyimpan transaksi. Silakan coba lagi."
        );
        return;
      }

      onSaved(data.transaction, isEdit);
      handleClose();
    } catch {
      setServerError(
        "Koneksi bermasalah saat menyimpan transaksi. Silakan coba lagi."
      );
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={isEdit ? "Ubah Transaksi" : "Tambah Transaksi"}
      description={
        isEdit
          ? "Perbarui detail pemasukan atau pengeluaran Anda."
          : "Catat pemasukan atau pengeluaran dalam Rupiah."
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <AnimatePresence>
          {serverError && (
            <motion.div
              key="tx-form-server-error"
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

        <fieldset className="space-y-1.5">
          <legend className="block text-[14px] font-semibold text-[var(--text)]">
            Jenis Transaksi
          </legend>
          <LayoutGroup id="tx-type-toggle">
            <div className="grid grid-cols-2 gap-3">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={SOFT_SPRING}
                onClick={() => handleSelectType("expense")}
                aria-pressed={selectedType === "expense"}
                className={cn(
                  "relative flex min-h-11 items-center justify-center gap-2 rounded-[12px] border px-3 py-2.5 text-[15px] font-semibold transition-colors",
                  selectedType === "expense"
                    ? "border-transparent text-[var(--danger)]"
                    : "neu-raised-sm border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                )}
              >
                {selectedType === "expense" && (
                  <motion.span
                    layoutId="tx-type-active"
                    aria-hidden="true"
                    transition={SOFT_SPRING}
                    className="neu-inset pointer-events-none absolute inset-0 rounded-[12px] border border-[var(--danger)]"
                  />
                )}
                <ArrowUpRight className="relative z-10 h-4 w-4" aria-hidden="true" />
                <span className="relative z-10">Pengeluaran</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={SOFT_SPRING}
                onClick={() => handleSelectType("income")}
                aria-pressed={selectedType === "income"}
                className={cn(
                  "relative flex min-h-11 items-center justify-center gap-2 rounded-[12px] border px-3 py-2.5 text-[15px] font-semibold transition-colors",
                  selectedType === "income"
                    ? "border-transparent text-[var(--success)]"
                    : "neu-raised-sm border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                )}
              >
                {selectedType === "income" && (
                  <motion.span
                    layoutId="tx-type-active"
                    aria-hidden="true"
                    transition={SOFT_SPRING}
                    className="neu-inset pointer-events-none absolute inset-0 rounded-[12px] border border-[var(--success)]"
                  />
                )}
                <ArrowDownLeft className="relative z-10 h-4 w-4" aria-hidden="true" />
                <span className="relative z-10">Pemasukan</span>
              </motion.button>
            </div>
          </LayoutGroup>
        </fieldset>

        <div className="space-y-1.5">
          <Label htmlFor="tx-amount">Nominal (Rp)</Label>
          <Input
            id="tx-amount"
            type="number"
            inputMode="numeric"
            min={1}
            step={100}
            placeholder="Contoh: 25000"
            className="tabular-nums"
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={
              errors.amount ? "tx-amount-error" : "tx-amount-help"
            }
            {...register("amount", { valueAsNumber: true })}
          />
          <AnimatePresence>
            {previewAmount && (
              <motion.p
                key={previewAmount}
                id="tx-amount-help"
                initial={{ opacity: 0.65, y: 2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--text-muted)] tabular-nums"
              >
                Pratinjau: {previewAmount}
              </motion.p>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {errors.amount && (
              <motion.p
                key="tx-amount-error"
                id="tx-amount-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--danger)]"
              >
                {errors.amount.message}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tx-category">Kategori</Label>
          <Select
            id="tx-category"
            aria-invalid={Boolean(errors.category_id)}
            aria-describedby={
              errors.category_id ? "tx-category-error" : undefined
            }
            {...register("category_id")}
          >
            {filteredCategories.length === 0 ? (
              <option value="">Belum ada kategori</option>
            ) : (
              filteredCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))
            )}
          </Select>
          <AnimatePresence>
            {errors.category_id && (
              <motion.p
                key="tx-category-error"
                id="tx-category-error"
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
          <Label htmlFor="tx-date">Tanggal</Label>
          <Input
            id="tx-date"
            type="date"
            aria-invalid={Boolean(errors.transaction_date)}
            aria-describedby={
              errors.transaction_date ? "tx-date-error" : undefined
            }
            {...register("transaction_date")}
          />
          <AnimatePresence>
            {errors.transaction_date && (
              <motion.p
                key="tx-date-error"
                id="tx-date-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--danger)]"
              >
                {errors.transaction_date.message}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tx-description">Catatan (opsional)</Label>
          <Input
            id="tx-description"
            type="text"
            placeholder="Contoh: Makan siang di kantin"
            maxLength={240}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? "tx-description-error" : undefined
            }
            {...register("description")}
          />
          <AnimatePresence>
            {errors.description && (
              <motion.p
                key="tx-description-error"
                id="tx-description-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--danger)]"
              >
                {errors.description.message}
              </motion.p>
            )}
          </AnimatePresence>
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
                "Simpan Transaksi"
              )}
            </Button>
          </motion.div>
        </div>
      </form>
    </Dialog>
  );
}
