import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Category } from "@/types/database";
import type { TransactionWithCategory } from "@/server/services/transactions";

const replaceMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => currentSearchParams,
  usePathname: () => "/transactions",
}));

import { TransactionsClient } from "@/components/transactions/transactions-client";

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
    name: "Uang Saku",
    type: "income",
    is_default: true,
    created_at: "2026-12-01T00:00:00Z",
  },
];

const sampleTransaction: TransactionWithCategory = {
  id: "33333333-3333-4333-8333-333333333333",
  user_id: "user-1",
  category_id: sampleCategories[0].id,
  amount: 25000,
  type: "expense",
  description: "Nasi goreng kantin",
  transaction_date: "2026-12-24",
  created_at: "2026-12-24T10:00:00Z",
  updated_at: "2026-12-24T10:00:00Z",
  category_name: "Makan & Minum",
  category_type: "expense",
};

describe("TransactionsClient", () => {
  beforeEach(() => {
    replaceMock.mockReset();
    currentSearchParams = new URLSearchParams();
    vi.restoreAllMocks();
  });

  it("shows empty state with CTA when there are no transactions", () => {
    render(
      <TransactionsClient
        initialTransactions={[]}
        initialSummary={{
          totalIncome: 0,
          totalExpense: 0,
          netCashFlow: 0,
          count: 0,
        }}
        initialCategories={sampleCategories}
        initialMonth="2026-12"
      />
    );

    expect(screen.getByText("Belum ada transaksi.")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /Tambah Transaksi/i }).length
    ).toBeGreaterThanOrEqual(1);
  });

  it("switches category options when toggling transaction type and validates amount", async () => {
    const user = userEvent.setup();
    render(
      <TransactionsClient
        initialTransactions={[]}
        initialSummary={{
          totalIncome: 0,
          totalExpense: 0,
          netCashFlow: 0,
          count: 0,
        }}
        initialCategories={sampleCategories}
        initialMonth="2026-12"
      />
    );

    await user.click(
      screen.getAllByRole("button", { name: /Tambah Transaksi/i })[0]
    );

    const dialog = screen.getByRole("dialog", { name: "Tambah Transaksi" });
    const categorySelect = within(dialog).getByLabelText("Kategori");
    expect(within(categorySelect).getByText("Makan & Minum")).toBeInTheDocument();
    expect(within(categorySelect).queryByText("Uang Saku")).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Pemasukan" }));
    expect(within(categorySelect).getByText("Uang Saku")).toBeInTheDocument();
    expect(
      within(categorySelect).queryByText("Makan & Minum")
    ).not.toBeInTheDocument();

    const descInput = within(dialog).getByLabelText("Catatan (opsional)");
    await user.type(descInput, "Kiriman bulanan");
    await user.click(
      within(dialog).getByRole("button", { name: "Simpan Transaksi" })
    );

    expect(
      await within(dialog).findByText("Nominal wajib diisi dengan angka.")
    ).toBeInTheDocument();
    expect(descInput).toHaveValue("Kiriman bulanan");
  });

  it("opens delete confirmation dialog, closes on Escape, and deletes on confirm", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            transactions: [],
            summary: {
              totalIncome: 0,
              totalExpense: 0,
              netCashFlow: 0,
              count: 0,
            },
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }
        )
      );

    const user = userEvent.setup();
    render(
      <TransactionsClient
        initialTransactions={[sampleTransaction]}
        initialSummary={{
          totalIncome: 0,
          totalExpense: 25000,
          netCashFlow: -25000,
          count: 1,
        }}
        initialCategories={sampleCategories}
        initialMonth="2026-12"
      />
    );

    expect(screen.getByText("Nasi goreng kantin")).toBeInTheDocument();

    // Uji tutup dengan Escape
    await user.click(
      screen.getByRole("button", { name: "Hapus transaksi Makan & Minum" })
    );
    expect(
      screen.getByRole("dialog", { name: "Hapus Transaksi?" })
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "Hapus Transaksi?" })
    ).not.toBeInTheDocument();

    // Buka ulang dan konfirmasi hapus
    await user.click(
      screen.getByRole("button", { name: "Hapus transaksi Makan & Minum" })
    );
    const deleteDialog = screen.getByRole("dialog", { name: "Hapus Transaksi?" });
    await user.click(
      within(deleteDialog).getByRole("button", { name: "Hapus Transaksi" })
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        `/api/transactions/${sampleTransaction.id}`,
        expect.objectContaining({ method: "DELETE" })
      );
    });

    expect(await screen.findByText("Belum ada transaksi.")).toBeInTheDocument();
  });

  it("adds a custom category inside Kelola Kategori dialog", async () => {
    const newCategory: Category = {
      id: "44444444-4444-4444-8444-444444444444",
      user_id: "user-1",
      name: "Paket Data",
      type: "expense",
      is_default: false,
      created_at: "2026-12-24T12:00:00Z",
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ category: newCategory }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    );

    const user = userEvent.setup();
    render(
      <TransactionsClient
        initialTransactions={[]}
        initialSummary={{
          totalIncome: 0,
          totalExpense: 0,
          netCashFlow: 0,
          count: 0,
        }}
        initialCategories={sampleCategories}
        initialMonth="2026-12"
      />
    );

    await user.click(screen.getByRole("button", { name: "Kelola Kategori" }));
    const dialog = screen.getByRole("dialog", { name: "Kelola Kategori" });

    await user.type(within(dialog).getByLabelText("Nama Kategori Baru"), "Paket Data");
    await user.click(
      within(dialog).getByRole("button", { name: "Tambah Kategori" })
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/categories",
        expect.objectContaining({ method: "POST" })
      );
    });

    expect(await within(dialog).findByText("Paket Data")).toBeInTheDocument();
  });
});
