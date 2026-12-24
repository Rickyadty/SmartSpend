import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BudgetUsageItem } from "@/lib/finance/budget-calculations";
import type { DashboardData } from "@/server/services/dashboard";
import type { Category } from "@/types/database";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="recharts-container">{children}</div>
  ),
  BarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="bar-chart">{children}</div>
  ),
  Bar: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

import { BudgetsClient } from "@/components/budgets/budgets-client";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

const sampleCategories: Category[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    user_id: "user-1",
    name: "Makan & Minum",
    type: "expense",
    is_default: true,
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    user_id: "user-1",
    name: "Transportasi",
    type: "expense",
    is_default: true,
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    user_id: "user-1",
    name: "Hiburan",
    type: "expense",
    is_default: true,
    created_at: "2026-12-01T00:00:00Z",
  },
];

const sampleBudgets: BudgetUsageItem[] = [
  {
    id: "b-over",
    category_id: sampleCategories[0].id,
    category_name: "Makan & Minum",
    limit_amount: 500000,
    spent_amount: 550000,
    remaining_amount: -50000,
    usage_percentage: 110,
    status: "over",
    period_start: "2026-12-01",
    period_end: "2026-12-31",
  },
  {
    id: "b-warning",
    category_id: sampleCategories[1].id,
    category_name: "Transportasi",
    limit_amount: 200000,
    spent_amount: 160000,
    remaining_amount: 40000,
    usage_percentage: 80,
    status: "warning",
    period_start: "2026-12-01",
    period_end: "2026-12-31",
  },
  {
    id: "b-safe",
    category_id: sampleCategories[2].id,
    category_name: "Hiburan",
    limit_amount: 300000,
    spent_amount: 90000,
    remaining_amount: 210000,
    usage_percentage: 30,
    status: "safe",
    period_start: "2026-12-01",
    period_end: "2026-12-31",
  },
];

const sampleDashboard: DashboardData = {
  period: "2026-12",
  periodStart: "2026-12-01",
  periodEnd: "2026-12-31",
  profile: {
    full_name: "Dina Pratama",
    monthly_allowance: 2500000,
  },
  summary: {
    totalIncome: 2500000,
    totalExpense: 800000,
    netCashFlow: 1700000,
    count: 4,
  },
  budgets: {
    items: sampleBudgets,
    summary: {
      totalLimit: 1000000,
      totalSpent: 800000,
      totalRemaining: 200000,
      overallUsagePercentage: 80,
      safeCount: 1,
      warningCount: 1,
      overCount: 1,
    },
  },
  expenseBreakdown: [
    {
      category_id: sampleCategories[0].id,
      category_name: "Makan & Minum",
      total_amount: 550000,
      percentage: 68.8,
      transaction_count: 2,
    },
    {
      category_id: sampleCategories[1].id,
      category_name: "Transportasi",
      total_amount: 160000,
      percentage: 20,
      transaction_count: 1,
    },
    {
      category_id: sampleCategories[2].id,
      category_name: "Hiburan",
      total_amount: 90000,
      percentage: 11.3,
      transaction_count: 1,
    },
  ],
  recentTransactions: [
    {
      id: "tx-1",
      user_id: "user-1",
      category_id: sampleCategories[0].id,
      amount: 35000,
      type: "expense",
      description: "Makan malam",
      transaction_date: "2026-12-24",
      created_at: "2026-12-24T12:00:00Z",
      updated_at: "2026-12-24T12:00:00Z",
      category_name: "Makan & Minum",
      category_type: "expense",
    },
  ],
};

describe("BudgetsClient", () => {
  it("renders status badges with icons, progressbars, and validates budget form", async () => {
    const user = userEvent.setup();
    render(
      <BudgetsClient
        initialItems={sampleBudgets}
        initialSummary={sampleDashboard.budgets.summary}
        expenseCategories={sampleCategories}
        initialPeriod="2026-12"
      />
    );

    expect(screen.getByText("Terlewat")).toBeInTheDocument();
    expect(screen.getByText("Hampir habis")).toBeInTheDocument();
    expect(screen.getByText("Aman")).toBeInTheDocument();
    expect(screen.getByText("Melebihi Rp50.000")).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(3);

    await user.click(screen.getByRole("button", { name: "Tambah Budget" }));
    const dialog = screen.getByRole("dialog", { name: "Tambah Budget" });
    await user.click(
      within(dialog).getByRole("button", { name: "Simpan Budget" })
    );

    expect(
      await within(dialog).findByText("Batas budget wajib diisi dengan angka.")
    ).toBeInTheDocument();
  });
});

describe("DashboardClient", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders summary cards with mobile-first net cash flow, chart text summary, and refetches on period change", async () => {
    const novemberData: DashboardData = {
      ...sampleDashboard,
      period: "2026-11",
      summary: {
        totalIncome: 1800000,
        totalExpense: 500000,
        netCashFlow: 1300000,
        count: 2,
      },
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ dashboard: novemberData }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<DashboardClient initialData={sampleDashboard} />);

    expect(screen.getAllByText("Rp2.500.000").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Rp1.700.000")).toBeInTheDocument();
    expect(screen.getByText("Rp800.000")).toBeInTheDocument();
    expect(
      screen.getByText("Ringkasan Pengeluaran per Kategori")
    ).toBeInTheDocument();
    expect(screen.getByText("Makan malam")).toBeInTheDocument();

    // Verifikasi Arus Kas Bersih memiliki order-1 untuk mobile-first
    const netLabel = screen.getByText("Arus Kas Bersih");
    expect(netLabel.closest(".order-1")).not.toBeNull();

    const periodInput = screen.getByLabelText("Periode");
    fireEvent.change(periodInput, { target: { value: "2026-11" } });

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith("/api/dashboard?period=2026-11");
    });

    expect(await screen.findByText("Rp1.300.000")).toBeInTheDocument();
  });
});
