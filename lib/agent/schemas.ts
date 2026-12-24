import { z } from "zod";
import { monthPeriodSchema } from "@/lib/validations/budget";
import {
  MAX_TRANSACTION_AMOUNT,
  isoDateSchema,
  transactionTypeSchema,
  uuidSchema,
} from "@/lib/validations/transaction";

export const ALLOWLISTED_TOOL_NAMES = [
  "get_transactions",
  "get_budget_summary",
  "analyze_expenses",
  "calculate_savings_capacity",
  "propose_budget",
  "apply_budget",
] as const;

export type AllowlistedToolName = (typeof ALLOWLISTED_TOOL_NAMES)[number];

export const chatRequestSchema = z.object({
  instruction: z
    .string()
    .trim()
    .min(2, "Tulis instruksi minimal 2 karakter.")
    .max(1000, "Instruksi maksimal 1000 karakter."),
});

const MAX_DATE_RANGE_DAYS = 366;

export const getTransactionsArgsSchema = z
  .object({
    start_date: isoDateSchema,
    end_date: isoDateSchema,
    type: transactionTypeSchema.optional(),
    category_name: z.string().trim().max(60).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  })
  .strict()
  .refine((data) => data.end_date >= data.start_date, {
    path: ["end_date"],
    message: "end_date tidak boleh lebih awal dari start_date.",
  })
  .refine(
    (data) => {
      const start = Date.parse(`${data.start_date}T00:00:00Z`);
      const end = Date.parse(`${data.end_date}T00:00:00Z`);
      const diffDays = (end - start) / (24 * 60 * 60 * 1000);
      return diffDays <= MAX_DATE_RANGE_DAYS;
    },
    {
      path: ["end_date"],
      message: "Rentang tanggal maksimal 366 hari.",
    }
  );

export const getBudgetSummaryArgsSchema = z
  .object({
    period: monthPeriodSchema,
  })
  .strict();

export const analyzeExpensesArgsSchema = z
  .object({
    period: monthPeriodSchema,
  })
  .strict();

export const calculateSavingsArgsSchema = z
  .object({
    period: monthPeriodSchema,
    target_savings: z
      .number()
      .finite("target_savings harus berupa angka yang valid.")
      .positive("target_savings harus lebih besar dari 0.")
      .max(MAX_TRANSACTION_AMOUNT)
      .optional(),
  })
  .strict();

export const proposeBudgetItemSchema = z
  .object({
    category_id: uuidSchema,
    proposed_limit: z
      .number()
      .finite("proposed_limit harus berupa angka yang valid.")
      .positive("proposed_limit harus lebih besar dari 0.")
      .max(MAX_TRANSACTION_AMOUNT),
    reason: z.string().trim().max(200).optional(),
  })
  .strict();

export const proposeBudgetArgsSchema = z
  .object({
    period_start: isoDateSchema,
    period_end: isoDateSchema,
    summary: z
      .string()
      .trim()
      .min(5, "Ringkasan proposal minimal 5 karakter.")
      .max(600, "Ringkasan proposal maksimal 600 karakter."),
    assumptions: z
      .array(z.string().trim().min(1).max(200))
      .max(8)
      .optional(),
    items: z
      .array(proposeBudgetItemSchema)
      .min(1, "Proposal minimal memiliki 1 kategori budget.")
      .max(20, "Proposal maksimal memiliki 20 kategori budget."),
  })
  .strict()
  .refine((data) => data.period_end >= data.period_start, {
    path: ["period_end"],
    message: "period_end tidak boleh lebih awal dari period_start.",
  })
  .refine(
    (data) => {
      const ids = new Set(data.items.map((item) => item.category_id));
      return ids.size === data.items.length;
    },
    {
      path: ["items"],
      message: "Tidak boleh ada category_id duplikat dalam satu proposal.",
    }
  );

export const applyBudgetArgsSchema = z
  .object({
    action_id: uuidSchema,
  })
  .strict();

export const storedProposalPayloadSchema = z.object({
  period_start: isoDateSchema,
  period_end: isoDateSchema,
  summary: z.string().min(1),
  assumptions: z.array(z.string()).optional(),
  items: z
    .array(
      z.object({
        category_id: uuidSchema,
        category_name: z.string().min(1),
        current_limit: z.number().finite().min(0),
        proposed_limit: z.number().finite().positive().max(MAX_TRANSACTION_AMOUNT),
        difference: z.number().finite(),
        reason: z.string().optional(),
      })
    )
    .min(1),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
