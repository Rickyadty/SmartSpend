import { z } from "zod";

export const MAX_MONTHLY_ALLOWANCE = 999_999_999_999;

export const profileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama tampilan minimal 2 karakter.")
    .max(80, "Nama tampilan maksimal 80 karakter."),
  monthly_allowance: z
    .number({
      error: "Nominal uang saku harus berupa angka.",
    })
    .finite("Nominal uang saku harus berupa angka yang valid.")
    .min(0, "Nominal uang saku tidak boleh negatif.")
    .max(MAX_MONTHLY_ALLOWANCE, "Nominal uang saku melebihi batas yang didukung."),
});

export type ProfileInput = z.infer<typeof profileSchema>;
