import { describe, expect, it } from "vitest";
import { summarizeTransactions } from "@/lib/finance/transaction-summary";
import {
  formatBulanIndonesia,
  formatTanggalIndonesia,
  getMonthDateRange,
  isValidIsoDate,
} from "@/lib/utils/date";
import {
  categorySchema,
  transactionFilterSchema,
  transactionSchema,
} from "@/lib/validations/transaction";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("date helpers", () => {
  it("computes accurate month date ranges including leap years", () => {
    expect(getMonthDateRange("2024-02")).toEqual({
      startDate: "2024-02-01",
      endDate: "2024-02-29",
    });
    expect(getMonthDateRange("2026-02")).toEqual({
      startDate: "2026-02-01",
      endDate: "2026-02-28",
    });
    expect(getMonthDateRange("2026-12")).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    });
    expect(getMonthDateRange("2026-13")).toBeNull();
    expect(getMonthDateRange("invalid")).toBeNull();
  });

  it("validates calendar dates and formats dates in Bahasa Indonesia", () => {
    expect(isValidIsoDate("2026-12-24")).toBe(true);
    expect(isValidIsoDate("2024-02-29")).toBe(true);
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(formatTanggalIndonesia("2026-12-24")).toBe("24 Des 2026");
    expect(formatBulanIndonesia("2026-12")).toBe("Desember 2026");
  });
});

describe("deterministic transaction summary", () => {
  it("sums income, expense, and net cash flow without floating-point drift", () => {
    const result = summarizeTransactions([
      { type: "income", amount: "1500000.10" },
      { type: "income", amount: 250000.2 },
      { type: "expense", amount: 35000.15 },
      { type: "expense", amount: "14999.85" },
    ]);

    expect(result).toEqual({
      totalIncome: 1750000.3,
      totalExpense: 50000,
      netCashFlow: 1700000.3,
      count: 4,
    });
  });

  it("returns zeroes for empty list", () => {
    expect(summarizeTransactions([])).toEqual({
      totalIncome: 0,
      totalExpense: 0,
      netCashFlow: 0,
      count: 0,
    });
  });
});

describe("transaction and category validation schemas", () => {
  it("validates categories properly", () => {
    expect(
      categorySchema.safeParse({ name: "Paket Data", type: "expense" }).success
    ).toBe(true);
    expect(
      categorySchema.safeParse({ name: "   ", type: "expense" }).success
    ).toBe(false);
    expect(
      categorySchema.safeParse({ name: "Bonus", type: "transfer" }).success
    ).toBe(false);
  });

  it("validates transactions and rejects invalid amounts or dates", () => {
    expect(
      transactionSchema.safeParse({
        type: "expense",
        category_id: VALID_UUID,
        amount: 25000,
        description: "Makan siang di kantin",
        transaction_date: "2026-12-24",
      }).success
    ).toBe(true);

    expect(
      transactionSchema.safeParse({
        type: "expense",
        category_id: VALID_UUID,
        amount: 0,
        description: "",
        transaction_date: "2026-12-24",
      }).success
    ).toBe(false);

    expect(
      transactionSchema.safeParse({
        type: "expense",
        category_id: "bukan-uuid",
        amount: 10000,
        description: "",
        transaction_date: "2026-12-24",
      }).success
    ).toBe(false);

    expect(
      transactionSchema.safeParse({
        type: "expense",
        category_id: VALID_UUID,
        amount: 10000,
        description: "",
        transaction_date: "2026-02-30",
      }).success
    ).toBe(false);

    expect(
      transactionSchema.safeParse({
        type: "expense",
        category_id: VALID_UUID,
        amount: 10000,
        description: "a".repeat(241),
        transaction_date: "2026-12-24",
      }).success
    ).toBe(false);
  });

  it("validates transaction filter query parameters", () => {
    expect(
      transactionFilterSchema.safeParse({
        type: "income",
        categoryId: VALID_UUID,
        startDate: "2026-12-01",
        endDate: "2026-12-31",
        limit: 50,
      }).success
    ).toBe(true);

    expect(
      transactionFilterSchema.safeParse({
        limit: 1000,
      }).success
    ).toBe(false);
  });
});
