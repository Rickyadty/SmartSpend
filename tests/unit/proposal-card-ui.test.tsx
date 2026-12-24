import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AgentAction } from "@/types/database";
import { ProposalCard } from "@/components/agent/proposal-card";

const pendingProposal: AgentAction = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  session_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  user_id: "user-1",
  action_type: "propose_budget",
  payload: {
    period_start: "2027-01-01",
    period_end: "2027-01-31",
    summary: "Kurangi batas makan agar bisa menabung Rp100.000.",
    assumptions: ["Memakai patokan uang saku bulanan Rp2.500.000."],
    items: [
      {
        category_id: "11111111-1111-4111-8111-111111111111",
        category_name: "Makan & Minum",
        current_limit: 600000,
        proposed_limit: 500000,
        difference: -100000,
        reason: "Rata-rata pengeluaran makan bulan lalu lebih rendah.",
      },
    ],
  },
  status: "pending",
  execution_result: null,
  error_message: null,
  approved_at: null,
  executed_at: null,
  created_at: "2026-12-24T12:00:00Z",
  updated_at: "2026-12-24T12:00:00Z",
};

function ProposalCardHarness({
  initialAction,
  onRequestRevision,
}: {
  initialAction: AgentAction;
  onRequestRevision?: (action: AgentAction) => void;
}) {
  const [action, setAction] = React.useState(initialAction);
  return (
    <ProposalCard
      action={action}
      onActionUpdated={setAction}
      onRequestRevision={onRequestRevision}
    />
  );
}

describe("ProposalCard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders before/after table and transitions to Diterapkan after clicking Setujui", async () => {
    const executedAction: AgentAction = {
      ...pendingProposal,
      status: "executed",
      approved_at: "2026-12-24T12:05:00Z",
      executed_at: "2026-12-24T12:05:01Z",
      execution_result: {
        applied_count: 1,
        period_start: "2027-01-01",
        period_end: "2027-01-31",
      },
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ action: executedAction, appliedCount: 1 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const user = userEvent.setup();
    render(<ProposalCardHarness initialAction={pendingProposal} />);

    expect(screen.getByText("Menunggu persetujuan")).toBeInTheDocument();
    expect(screen.getByText("Makan & Minum")).toBeInTheDocument();
    expect(screen.getAllByText("Rp600.000").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Rp500.000").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("-Rp100.000").length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole("button", { name: "Setujui" }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        `/api/agent/actions/${pendingProposal.id}/approve`,
        expect.objectContaining({ method: "POST" })
      );
    });

    expect(await screen.findByText("Diterapkan")).toBeInTheDocument();
    expect(screen.getByText("Lihat Budget Terbaru")).toBeInTheDocument();
  });

  it("transitions to Ditolak after clicking Tolak", async () => {
    const rejectedAction: AgentAction = {
      ...pendingProposal,
      status: "rejected",
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ action: rejectedAction }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const user = userEvent.setup();
    render(<ProposalCardHarness initialAction={pendingProposal} />);

    await user.click(screen.getByRole("button", { name: "Tolak" }));

    expect(await screen.findByText("Ditolak")).toBeInTheDocument();
  });

  it("blocks approval and offers Susun Ulang Proposal on 409 STALE_PROPOSAL", async () => {
    const onRevise = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: "Batas budget sudah berubah sejak proposal dibuat.",
          code: "STALE_PROPOSAL",
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    const user = userEvent.setup();
    render(
      <ProposalCardHarness
        initialAction={pendingProposal}
        onRequestRevision={onRevise}
      />
    );

    await user.click(screen.getByRole("button", { name: "Setujui" }));

    expect(
      await screen.findByText(
        "Batas budget sudah berubah sejak proposal dibuat."
      )
    ).toBeInTheDocument();

    const rebuildBtn = screen.getByRole("button", {
      name: "Susun Ulang Proposal",
    });
    expect(rebuildBtn).toBeInTheDocument();
    await user.click(rebuildBtn);
    expect(onRevise).toHaveBeenCalledWith(pendingProposal);
  });
});
