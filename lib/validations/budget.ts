import { z } from "zod";
import { getMonthDateRange } from "@/lib/utils/date";
import {
  MAX_TRANSACTION_AMOUNT,
  isoDateSchema,
  uuidSchema,
} from "@/lib/validations/transaction";

const limitAmountSchema = z
  .number({
    error: "Batas budget wajib diisi dengan angka.",
  })
  .finite("Batas budget tidak valid.")
  .positive("Batas budget harus lebih besar dari Rp0.")
  .max(MAX_TRANSACTION_AMOUNT, "Batas budget melebihi batas yang didukung.");

export const createBudgetSchema = z
  .object({
    category_id: uuidSchema,
    limit_amount: limitAmountSchema,
    period_start: isoDateSchema,
    period_end: isoDateSchema,
  })
  .refine((data) => data.period_end >= data.period_start, {
    path: ["period_end"],
    message: "Tanggal akhir tidak boleh lebih awal dari tanggal mulai.",
  });

export const updateBudgetSchema = z
  .object({
    limit_amount: limitAmountSchema,
    period_start: isoDateSchema,
    period_end: isoDateSchema,
  })
  .refine((data) => data.period_end >= data.period_start, {
    path: ["period_end"],
    message: "Tanggal akhir tidak boleh lebih awal dari tanggal mulai.",
  });

export const monthPeriodSchema = z
  .string()
  .trim()
  .refine(
    (value) => Boolean(getMonthDateRange(value)),
    "Format periode harus YYYY-MM yang valid."
  );

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
