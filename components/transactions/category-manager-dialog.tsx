"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Loader2, Plus, Trash2 } from "lucide-react";
import {
  categorySchema,
  type CategoryInput,
} from "@/lib/validations/transaction";
import type { Category } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SOFT_EASE, SOFT_SPRING } from "@/components/ui/motion";
import { Select } from "@/components/ui/select";

export interface CategoryManagerDialogProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  onCategoriesChange: (nextCategories: Category[]) => void;
}

export function CategoryManagerDialog({
  open,
  onClose,
  categories,
  onCategoriesChange,
}: CategoryManagerDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      type: "expense",
    },
  });

  const handleClose = () => {
    setServerError(null);
    onClose();
  };

  const onSubmit = async (values: CategoryInput) => {
    setServerError(null);
    try {
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => ({}))) as {
        category?: Category;
        error?: string;
      };

      if (!response.ok || !data.category) {
        setServerError(
          data.error ?? "Gagal menambahkan kategori. Silakan coba lagi."
        );
        return;
      }

      onCategoriesChange([...categories, data.category]);
      reset({ name: "", type: values.type });
    } catch {
      setServerError("Koneksi bermasalah saat menambahkan kategori.");
    }
  };

  const handleDelete = async (category: Category) => {
    setServerError(null);
    setDeletingId(category.id);
    try {
      const response = await fetch(`/api/categories/${category.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setServerError(data.error ?? "Gagal menghapus kategori.");
        return;
      }

      onCategoriesChange(categories.filter((item) => item.id !== category.id));
    } catch {
      setServerError("Koneksi bermasalah saat menghapus kategori.");
    } finally {
      setDeletingId(null);
    }
  };

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Kelola Kategori"
      description="Tambahkan atau hapus kategori pemasukan dan pengeluaran milik Anda."
    >
      <div className="space-y-5">
        <AnimatePresence>
          {serverError && (
            <motion.div
              key="cat-server-error"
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

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Nama Kategori Baru</Label>
              <Input
                id="cat-name"
                placeholder="Contoh: Paket Data"
                maxLength={60}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "cat-name-error" : undefined}
                {...register("name")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-type">Jenis</Label>
              <Select id="cat-type" {...register("type")}>
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
              </Select>
            </div>
          </div>
          <AnimatePresence>
            {errors.name && (
              <motion.p
                key="cat-name-error"
                id="cat-name-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--danger)]"
              >
                {errors.name.message}
              </motion.p>
            )}
          </AnimatePresence>
          <motion.div
            whileHover={isSubmitting ? undefined : { y: -1 }}
            whileTap={isSubmitting ? undefined : { scale: 0.97 }}
            transition={SOFT_SPRING}
            className="inline-block"
          >
            <Button type="submit" disabled={isSubmitting} size="sm">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Menambah...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Kategori
                </>
              )}
            </Button>
          </motion.div>
        </form>

        <div className="space-y-4 border-t border-[#cfd3e1] pt-4">
          <section className="space-y-2">
            <h3 className="text-[14px] font-bold text-[var(--text)]">
              Pengeluaran ({expenseCategories.length})
            </h3>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {expenseCategories.map((cat) => (
                  <motion.li
                    key={cat.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.22, ease: SOFT_EASE }}
                    className="neu-inset flex items-center justify-between gap-2 rounded-[12px] px-3 py-2"
                  >
                    <span className="truncate text-[15px] text-[var(--text)]">
                      {cat.name}
                    </span>
                    <motion.button
                      type="button"
                      whileHover={deletingId === cat.id ? undefined : { y: -1 }}
                      whileTap={deletingId === cat.id ? undefined : { scale: 0.94 }}
                      transition={SOFT_SPRING}
                      onClick={() => handleDelete(cat)}
                      disabled={deletingId === cat.id}
                      aria-label={`Hapus kategori ${cat.name}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-[var(--danger)] hover:bg-[#ebd9dd] disabled:opacity-50"
                    >
                      {deletingId === cat.id ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </motion.button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-[14px] font-bold text-[var(--text)]">
              Pemasukan ({incomeCategories.length})
            </h3>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {incomeCategories.map((cat) => (
                  <motion.li
                    key={cat.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.22, ease: SOFT_EASE }}
                    className="neu-inset flex items-center justify-between gap-2 rounded-[12px] px-3 py-2"
                  >
                    <span className="truncate text-[15px] text-[var(--text)]">
                      {cat.name}
                    </span>
                    <motion.button
                      type="button"
                      whileHover={deletingId === cat.id ? undefined : { y: -1 }}
                      whileTap={deletingId === cat.id ? undefined : { scale: 0.94 }}
                      transition={SOFT_SPRING}
                      onClick={() => handleDelete(cat)}
                      disabled={deletingId === cat.id}
                      aria-label={`Hapus kategori ${cat.name}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-[var(--danger)] hover:bg-[#ebd9dd] disabled:opacity-50"
                    >
                      {deletingId === cat.id ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </motion.button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>
        </div>
      </div>
    </Dialog>
  );
}
