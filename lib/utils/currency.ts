const MAX_SAFE_CENTS = Number.MAX_SAFE_INTEGER;

/**
 * Mengonversi nilai nominal (angka atau string desimal) menjadi integer sen
 * agar perhitungan keuangan bebas dari kesalahan floating-point.
 */
export function toCents(amount: number | string): number {
  if (typeof amount === "number") {
    if (!Number.isFinite(amount)) {
      throw new Error("Nominal harus berupa angka yang valid.");
    }
    const cents = Math.round((amount + Number.EPSILON * Math.sign(amount)) * 100);
    if (!Number.isSafeInteger(cents) || Math.abs(cents) > MAX_SAFE_CENTS) {
      throw new Error("Nominal melebihi batas aman perhitungan.");
    }
    return cents === 0 ? 0 : cents;
  }

  const trimmed = amount.trim();
  if (!trimmed || !/^-?\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error("Format nominal tidak valid.");
  }

  const isNegative = trimmed.startsWith("-");
  const unsigned = isNegative ? trimmed.slice(1) : trimmed;
  const [integerPart, fractionalPart = ""] = unsigned.split(".");

  const paddedFraction = (fractionalPart + "00").slice(0, 3);
  const baseCentsStr = `${integerPart}${paddedFraction.slice(0, 2)}`;
  const roundingDigit = Number(paddedFraction[2] ?? "0");

  let centsBig = BigInt(baseCentsStr);
  if (roundingDigit >= 5) {
    centsBig += BigInt(1);
  }
  if (isNegative) {
    centsBig = -centsBig;
  }

  const cents = Number(centsBig);
  if (!Number.isSafeInteger(cents)) {
    throw new Error("Nominal melebihi batas aman perhitungan.");
  }
  return cents === 0 ? 0 : cents;
}

/**
 * Mengonversi integer sen kembali ke angka desimal rupiah.
 */
export function fromCents(cents: number): number {
  if (!Number.isFinite(cents)) {
    throw new Error("Nilai sen tidak valid.");
  }
  const value = Math.round(cents) / 100;
  return value === 0 ? 0 : value;
}

/**
 * Memformat angka ke format Rupiah sesuai DESIGN.md (contoh: Rp1.250.000).
 * Menampilkan 2 angka desimal hanya jika terdapat nilai sen non-nol.
 */
export function formatRupiah(amount: number | string): string {
  const cents = toCents(amount);
  const isNegative = cents < 0;
  const absCents = Math.abs(cents);
  const hasFraction = absCents % 100 !== 0;

  const formattedNumber = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(absCents / 100);

  return `${isNegative ? "-" : ""}Rp${formattedNumber}`;
}

/**
 * Memformat nominal bertanda + atau - untuk baris transaksi.
 */
export function formatSignedRupiah(
  amount: number | string,
  type: "income" | "expense"
): string {
  const absCents = Math.abs(toCents(amount));
  const sign = type === "income" ? "+" : "-";
  return `${sign}${formatRupiah(fromCents(absCents))}`;
}
