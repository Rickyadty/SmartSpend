"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Loader2, Trash2 } from "lucide-react";
import type { BudgetUsageItem } from "@/lib/finance/budget-calculations";
import { formatRupiah } from "@/lib/utils/currency";
import { formatTanggalIndonesia } from "@/lib/utils/date";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SOFT_EASE, SOFT_SPRING } from "@/components/ui/motion";

export interface DeleteBudgetDialogProps {
  budget: BudgetUsageItem | null;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export function DeleteBudgetDialog({
  budget,
  onClose,
  onDeleted,
}: DeleteBudgetDialogProps) {
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleClose = () => {
    setErrorMessage(null);
    onClose();
  };

  const handleConfirmDelete = async () => {
    if (!budget) {
      return;
    }

    setIsDeleting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/budgets/${budget.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setErrorMessage(data.error ?? "Gagal menghapus budget.");
        return;
      }
      onDeleted(budget.id);
      handleClose();
    } catch {
      setErrorMessage("Koneksi bermasalah saat menghapus budget.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog
      open={Boolean(budget)}
      onClose={handleClose}
      title="Hapus Budget?"
      description="Transaksi Anda tidak akan ikut terhapus."
    >
      {budget && (
        <div className="space-y-4">
          <AnimatePresence>
            {errorMessage && (
              <motion.div
                key="delete-budget-error"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="flex items-start gap-2.5 rounded-[12px] border border-[var(--danger)] bg-[#f2dadb] p-3 text-[14px] text-[var(--danger)]"
              >
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: SOFT_EASE }}
            className="neu-inset rounded-[12px] p-3.5 text-[14px]"
          >
            <p className="font-bold text-[var(--text)]">
              {budget.category_name}
            </p>
            <p className="text-[var(--text-muted)]">
              {formatTanggalIndonesia(budget.period_start)} s.d.{" "}
              {formatTanggalIndonesia(budget.period_end)}
            </p>
            <p className="mt-2 font-bold text-[var(--text)] tabular-nums">
              Batas: {formatRupiah(budget.limit_amount)}
            </p>
          </motion.div>

          <div className="flex flex-wrap justify-end gap-3">
            <motion.div
              whileHover={isDeleting ? undefined : { y: -1 }}
              whileTap={isDeleting ? undefined : { scale: 0.97 }}
              transition={SOFT_SPRING}
            >
              <Button
                type="button"
                variant="secondary"
                onClick={handleClose}
                disabled={isDeleting}
              >
                Batal
              </Button>
            </motion.div>
            <motion.div
              whileHover={isDeleting ? undefined : { y: -1 }}
              whileTap={isDeleting ? undefined : { scale: 0.97 }}
              transition={SOFT_SPRING}
            >
              <Button
                type="button"
                variant="danger"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Hapus Budget
                  </>
                )}
              </Button>
            </motion.div>
          </div>
        </div>
      )}
    </Dialog>
  );
}
