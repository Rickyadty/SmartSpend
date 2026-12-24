import { fromCents, toCents } from "@/lib/utils/currency";
import type { TransactionType } from "@/types/database";

export interface TransactionSummary {
  totalIncome: number;
  totalExpense: number;
  netCashFlow: number;
  count: number;
}

/**
 * Menghitung ringkasan pemasukan, pengeluaran, dan arus kas bersih secara
 * deterministik menggunakan integer sen agar bebas kesalahan floating-point.
 */
export function summarizeTransactions(
  items: ReadonlyArray<{ amount: number | string; type: TransactionType }>
): TransactionSummary {
  let incomeCents = 0;
  let expenseCents = 0;

  for (const item of items) {
    const cents = Math.abs(toCents(item.amount));
    if (item.type === "income") {
      incomeCents += cents;
    } else {
      expenseCents += cents;
    }
  }

  return {
    totalIncome: fromCents(incomeCents),
    totalExpense: fromCents(expenseCents),
    netCashFlow: fromCents(incomeCents - expenseCents),
    count: items.length,
  };
}
