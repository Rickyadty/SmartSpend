import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const rootDir = path.resolve(__dirname, "../..");

describe("security boundaries", () => {
  it("keeps secret env placeholders empty and never prefixes secrets with NEXT_PUBLIC_", () => {
    const envExample = fs.readFileSync(
      path.join(rootDir, ".env.example"),
      "utf8"
    );

    expect(envExample).toMatch(/^NEXT_PUBLIC_SUPABASE_URL=$/m);
    expect(envExample).toMatch(/^NEXT_PUBLIC_SUPABASE_ANON_KEY=$/m);
    expect(envExample).toMatch(/^SUPABASE_SERVICE_ROLE_KEY=$/m);
    expect(envExample).toMatch(/^GEMINI_API_KEY=$/m);
    expect(envExample).not.toMatch(/NEXT_PUBLIC_.*SERVICE_ROLE/i);
    expect(envExample).not.toMatch(/NEXT_PUBLIC_.*GEMINI/i);
    expect(envExample).not.toMatch(/NEXT_PUBLIC_.*AI_PROVIDER/i);
  });

  it("ensures browser Supabase client never references server secrets", () => {
    const clientCode = fs.readFileSync(
      path.join(rootDir, "lib/supabase/client.ts"),
      "utf8"
    );

    expect(clientCode).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(clientCode).not.toContain("GEMINI_API_KEY");
    expect(clientCode).not.toContain("server-only");
    expect(clientCode).not.toContain("server/env");
  });

  it("guards server-only env and Supabase modules with server-only", () => {
    const serverEnv = fs.readFileSync(path.join(rootDir, "server/env.ts"), "utf8");
    const serverSupabase = fs.readFileSync(
      path.join(rootDir, "lib/supabase/server.ts"),
      "utf8"
    );
    const serverAuth = fs.readFileSync(
      path.join(rootDir, "server/auth/session.ts"),
      "utf8"
    );

    expect(serverEnv).toContain('import "server-only";');
    expect(serverSupabase).toContain('import "server-only";');
    expect(serverAuth).toContain('import "server-only";');
  });
});
