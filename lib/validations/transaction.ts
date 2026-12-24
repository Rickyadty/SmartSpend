import { z } from "zod";
import { isValidIsoDate } from "@/lib/utils/date";

export const MAX_TRANSACTION_AMOUNT = 999_999_999_999;

export const uuidSchema = z.string().uuid("ID tidak valid.");

export const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
  .refine(isValidIsoDate, "Tanggal tidak valid di kalender.");

export const transactionTypeSchema = z.enum(["income", "expense"], {
  error: "Pilih jenis transaksi yang valid.",
});

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi.")
    .max(60, "Nama kategori maksimal 60 karakter."),
  type: transactionTypeSchema,
});

export const transactionSchema = z.object({
  type: transactionTypeSchema,
  category_id: z.string().uuid("Pilih kategori yang valid."),
  amount: z
    .number({
      error: "Nominal wajib diisi dengan angka.",
    })
    .finite("Nominal tidak valid.")
    .positive("Nominal harus lebih besar dari Rp0.")
    .max(MAX_TRANSACTION_AMOUNT, "Nominal melebihi batas yang didukung."),
  description: z
    .string()
    .trim()
    .max(240, "Catatan maksimal 240 karakter."),
  transaction_date: isoDateSchema,
});

export const transactionFilterSchema = z.object({
  type: transactionTypeSchema.optional(),
  categoryId: uuidSchema.optional(),
  startDate: isoDateSchema.optional(),
  endDate: isoDateSchema.optional(),
  q: z.string().trim().max(100, "Kata kunci pencarian maksimal 100 karakter.").optional(),
  limit: z.number().int().min(1).max(500).optional(),
});

export type CategoryInput = z.infer<typeof categorySchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type TransactionFilterInput = z.infer<typeof transactionFilterSchema>;
