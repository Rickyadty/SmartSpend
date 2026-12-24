"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Loader2, Trash2 } from "lucide-react";
import { formatSignedRupiah } from "@/lib/utils/currency";
import { formatTanggalIndonesia } from "@/lib/utils/date";
import type { TransactionWithCategory } from "@/server/services/transactions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SOFT_EASE, SOFT_SPRING } from "@/components/ui/motion";

export interface DeleteTransactionDialogProps {
  transaction: TransactionWithCategory | null;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export function DeleteTransactionDialog({
  transaction,
  onClose,
  onDeleted,
}: DeleteTransactionDialogProps) {
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleClose = () => {
    setErrorMessage(null);
    onClose();
  };

  const handleConfirmDelete = async () => {
    if (!transaction) {
      return;
    }

    setIsDeleting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/transactions/${transaction.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setErrorMessage(data.error ?? "Gagal menghapus transaksi.");
        return;
      }

      onDeleted(transaction.id);
      handleClose();
    } catch {
      setErrorMessage("Koneksi bermasalah saat menghapus transaksi.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog
      open={Boolean(transaction)}
      onClose={handleClose}
      title="Hapus Transaksi?"
      description="Transaksi yang dihapus tidak dapat dikembalikan."
    >
      {transaction && (
        <div className="space-y-4">
          <AnimatePresence>
            {errorMessage && (
              <motion.div
                key="delete-tx-error"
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
              {transaction.category_name}
            </p>
            {transaction.description && (
              <p className="text-[var(--text-muted)]">
                {transaction.description}
              </p>
            )}
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[var(--text-muted)]">
                {formatTanggalIndonesia(transaction.transaction_date)}
              </span>
              <span
                className={`font-bold tabular-nums ${
                  transaction.type === "income"
                    ? "text-[var(--success)]"
                    : "text-[var(--danger)]"
                }`}
              >
                {formatSignedRupiah(transaction.amount, transaction.type)}
              </span>
            </div>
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
                    Hapus Transaksi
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
