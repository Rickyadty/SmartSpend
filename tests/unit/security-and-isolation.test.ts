import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireAuthenticatedUserMock = vi.fn();

vi.mock("@/server/auth/session", () => ({
  requireAuthenticatedUser: () => requireAuthenticatedUserMock(),
  getAuthenticatedUser: vi.fn().mockResolvedValue(null),
}));

import { GET as getTransactions } from "@/app/api/transactions/route";
import { POST as createBudget } from "@/app/api/budgets/route";
import { GET as getDashboard } from "@/app/api/dashboard/route";
import { POST as agentChat } from "@/app/api/agent/chat/route";
import { POST as approveAction } from "@/app/api/agent/actions/[id]/approve/route";
import { POST as rejectAction } from "@/app/api/agent/actions/[id]/reject/route";

const rootDir = path.resolve(__dirname, "../..");

function walkFiles(dir: string, matcher: (name: string) => boolean): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, matcher));
    } else if (matcher(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("API authentication enforcement", () => {
  beforeEach(() => {
    requireAuthenticatedUserMock.mockReset();
    requireAuthenticatedUserMock.mockResolvedValue({
      user: null,
      errorResponse: NextResponse.json(
        { error: "Sesi tidak valid. Silakan masuk terlebih dahulu." },
        { status: 401 }
      ),
    });
  });

  it("ensures every protected API route file calls requireAuthenticatedUser()", () => {
    const apiFiles = walkFiles(path.join(rootDir, "app/api"), (name) =>
      name === "route.ts"
    );

    const publicRoutes = [
      path.join("app", "api", "health", "route.ts"),
      path.join("app", "api", "auth", "signout", "route.ts"),
    ];

    const protectedFiles = apiFiles.filter(
      (file) => !publicRoutes.some((pub) => file.endsWith(pub))
    );

    expect(protectedFiles.length).toBeGreaterThanOrEqual(8);
    for (const file of protectedFiles) {
      const source = fs.readFileSync(file, "utf8");
      expect(source, `Missing auth guard in ${file}`).toContain(
        "requireAuthenticatedUser"
      );
    }
  });

  it("rejects unauthenticated requests with HTTP 401 across critical endpoints", async () => {
    const txRes = await getTransactions(
      new NextRequest("http://localhost:3000/api/transactions")
    );
    expect(txRes.status).toBe(401);

    const budgetRes = await createBudget(
      new Request("http://localhost:3000/api/budgets", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(budgetRes.status).toBe(401);

    const dashboardRes = await getDashboard(
      new NextRequest("http://localhost:3000/api/dashboard?period=2026-12")
    );
    expect(dashboardRes.status).toBe(401);

    const chatRes = await agentChat(
      new Request("http://localhost:3000/api/agent/chat", {
        method: "POST",
        body: JSON.stringify({ instruction: "Halo" }),
      })
    );
    expect(chatRes.status).toBe(401);

    const approveRes = await approveAction(
      new Request("http://localhost:3000/api/agent/actions/id/approve", {
        method: "POST",
      }),
      {
        params: Promise.resolve({ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }),
      }
    );
    expect(approveRes.status).toBe(401);

    const rejectRes = await rejectAction(
      new Request("http://localhost:3000/api/agent/actions/id/reject", {
        method: "POST",
      }),
      {
        params: Promise.resolve({ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }),
      }
    );
    expect(rejectRes.status).toBe(401);
  });
});

describe("secret isolation and client bundle checks", () => {
  it("prevents client components from importing server secrets or server-only modules", () => {
    const files = [
      ...walkFiles(path.join(rootDir, "app"), (n) => /\.(ts|tsx)$/.test(n)),
      ...walkFiles(path.join(rootDir, "components"), (n) =>
        /\.(ts|tsx)$/.test(n)
      ),
    ];

    const forbidden = [
      "SUPABASE_SERVICE_ROLE_KEY",
      "GEMINI_API_KEY",
      "server/env",
      "lib/supabase/server",
      "server/agent/gemini-client",
    ];

    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      if (!source.includes('"use client"') && !source.includes("'use client'")) {
        continue;
      }
      for (const token of forbidden) {
        expect(source, `Client file ${file} references ${token}`).not.toContain(
          token
        );
      }
    }
  });

  it("ensures built client static JS chunks do not contain secret variable names", () => {
    const staticDir = path.join(rootDir, ".next", "static");
    if (!fs.existsSync(staticDir)) {
      return;
    }

    const chunks = walkFiles(staticDir, (name) => name.endsWith(".js"));
    for (const chunk of chunks) {
      const content = fs.readFileSync(chunk, "utf8");
      expect(content).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
      expect(content).not.toContain("GEMINI_API_KEY");
    }
  });

  it("includes a rollback-safe two-user RLS verification SQL script", () => {
    const sqlPath = path.join(
      rootDir,
      "supabase",
      "tests",
      "verify_rls_two_users.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("ROLLBACK;");
    expect(sql).toContain("approve_and_apply_budget_action");
    expect(sql).toContain("ALL RLS & APPROVAL SECURITY CHECKS PASSED");
  });
});
