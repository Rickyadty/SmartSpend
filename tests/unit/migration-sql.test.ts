import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const migrationPath = path.resolve(
  __dirname,
  "../../supabase/migrations/20261224000001_initial_schema.sql"
);

describe("initial database migration", () => {
  const sql = fs.readFileSync(migrationPath, "utf8");

  it("defines all six core P0 tables with RLS enabled", () => {
    const tables = [
      "users",
      "categories",
      "transactions",
      "budgets",
      "agent_sessions",
      "agent_actions",
    ];

    for (const table of tables) {
      expect(sql).toMatch(
        new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}\\b`, "i")
      );
      expect(sql).toMatch(
        new RegExp(
          `ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY;`,
          "i"
        )
      );
    }
  });

  it("uses NUMERIC(15, 2) for monetary columns", () => {
    expect(sql).toMatch(/monthly_allowance\s+NUMERIC\(15,\s*2\)/i);
    expect(sql).toMatch(/amount\s+NUMERIC\(15,\s*2\)/i);
    expect(sql).toMatch(/limit_amount\s+NUMERIC\(15,\s*2\)/i);
  });

  it("uses pending instead of proposed for agent action status", () => {
    expect(sql).toMatch(/DEFAULT 'pending'/i);
    expect(sql).toMatch(
      /CHECK \(status IN \('pending', 'approved', 'rejected', 'cancelled', 'executed', 'failed'\)\)/i
    );
    expect(sql).not.toMatch(/DEFAULT 'proposed'/i);
    expect(sql).not.toMatch(/'proposed'/i);
  });

  it("seeds default Indonesian student categories", () => {
    expect(sql).toContain("Uang Saku");
    expect(sql).toContain("Beasiswa");
    expect(sql).toContain("Makan & Minum");
    expect(sql).toContain("Transportasi");
    expect(sql).toContain("Kost & Tempat Tinggal");
    expect(sql).toContain("Kebutuhan Kuliah");
  });

  it("protects budget execution with auth.uid() and FOR UPDATE locking", () => {
    expect(sql).toMatch(
      /CREATE OR REPLACE FUNCTION public\.approve_and_apply_budget_action/i
    );
    expect(sql).toContain("v_user_id := auth.uid();");
    expect(sql).toContain("FOR UPDATE;");
    expect(sql).toContain("IF v_action.status <> 'pending' THEN");
    expect(sql).toContain("REVOKE ALL ON FUNCTION public.approve_and_apply_budget_action(UUID) FROM PUBLIC;");
  });

  it("omits DELETE policy on agent_actions to preserve audit records", () => {
    expect(sql).not.toMatch(/CREATE POLICY agent_actions_delete_own/i);
  });
});
