import { describe, expect, it } from "vitest";
import {
  formatRupiah,
  formatSignedRupiah,
  fromCents,
  toCents,
} from "@/lib/utils/currency";

describe("currency utilities", () => {
  it("converts numbers and decimal strings to exact integer cents", () => {
    expect(toCents(0)).toBe(0);
    expect(toCents(1250000)).toBe(125000000);
    expect(toCents("12500.5")).toBe(1250050);
    expect(toCents("19999.99")).toBe(1999999);
    expect(toCents("-50000.25")).toBe(-5000025);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents("100.005")).toBe(10001);
  });

  it("rejects invalid amounts", () => {
    expect(() => toCents(Number.NaN)).toThrow();
    expect(() => toCents(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => toCents("")).toThrow();
    expect(() => toCents("abc")).toThrow();
  });

  it("converts integer cents back to decimal rupiah", () => {
    expect(fromCents(0)).toBe(0);
    expect(fromCents(125000000)).toBe(1250000);
    expect(fromCents(125050)).toBe(1250.5);
    expect(fromCents(-5000025)).toBe(-50000.25);
  });

  it("formats rupiah values cleanly according to DESIGN.md", () => {
    expect(formatRupiah(0)).toBe("Rp0");
    expect(formatRupiah(1250000)).toBe("Rp1.250.000");
    expect(formatRupiah(-50000)).toBe("-Rp50.000");
    expect(formatRupiah("15000.5")).toBe("Rp15.000,50");
    expect(formatRupiah("2500000.00")).toBe("Rp2.500.000");
  });

  it("formats signed rupiah amounts for income and expense rows", () => {
    expect(formatSignedRupiah(1500000, "income")).toBe("+Rp1.500.000");
    expect(formatSignedRupiah(35000, "expense")).toBe("-Rp35.000");
    expect(formatSignedRupiah(-35000, "expense")).toBe("-Rp35.000");
  });
});
