import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { profileSchema } from "@/lib/validations/profile";
import {
  isAuthRoute,
  isProtectedRoute,
  sanitizeRedirectPath,
} from "@/lib/supabase/route-rules";

describe("route rules", () => {
  it("identifies protected and auth routes accurately", () => {
    expect(isProtectedRoute("/dashboard")).toBe(true);
    expect(isProtectedRoute("/transactions/new")).toBe(true);
    expect(isProtectedRoute("/onboarding")).toBe(true);
    expect(isProtectedRoute("/settings")).toBe(true);
    expect(isProtectedRoute("/masuk")).toBe(false);
    expect(isProtectedRoute("/")).toBe(false);

    expect(isAuthRoute("/masuk")).toBe(true);
    expect(isAuthRoute("/daftar")).toBe(true);
    expect(isAuthRoute("/dashboard")).toBe(false);
  });

  it("sanitizes redirect paths to prevent open redirects", () => {
    expect(sanitizeRedirectPath("/transactions?tambah=1")).toBe(
      "/transactions?tambah=1"
    );
    expect(sanitizeRedirectPath("https://evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath(null)).toBe("/dashboard");
    expect(sanitizeRedirectPath(undefined, "/onboarding")).toBe("/onboarding");
  });
});

describe("auth and profile validation schemas", () => {
  it("validates login credentials", () => {
    expect(
      loginSchema.safeParse({
        email: "mahasiswa@kampus.ac.id",
        password: "secret",
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "bukan-email",
        password: "",
      }).success
    ).toBe(false);
  });

  it("validates registration fields and matching passwords", () => {
    expect(
      registerSchema.safeParse({
        full_name: "Dina Pratama",
        email: "dina@kampus.ac.id",
        password: "password123",
        confirm_password: "password123",
      }).success
    ).toBe(true);

    const mismatch = registerSchema.safeParse({
      full_name: "Dina Pratama",
      email: "dina@kampus.ac.id",
      password: "password123",
      confirm_password: "berbeda123",
    });
    expect(mismatch.success).toBe(false);

    const shortPw = registerSchema.safeParse({
      full_name: "Dina Pratama",
      email: "dina@kampus.ac.id",
      password: "short",
      confirm_password: "short",
    });
    expect(shortPw.success).toBe(false);
  });

  it("validates profile fields and non-negative monthly allowance", () => {
    expect(
      profileSchema.safeParse({
        full_name: "Raka Wijaya",
        monthly_allowance: 2500000,
      }).success
    ).toBe(true);

    expect(
      profileSchema.safeParse({
        full_name: "Raka Wijaya",
        monthly_allowance: 0,
      }).success
    ).toBe(true);

    expect(
      profileSchema.safeParse({
        full_name: "Raka Wijaya",
        monthly_allowance: -50000,
      }).success
    ).toBe(false);

    expect(
      profileSchema.safeParse({
        full_name: "A",
        monthly_allowance: 1500000,
      }).success
    ).toBe(false);
  });
});
