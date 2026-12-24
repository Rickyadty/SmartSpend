import { formatRupiah, fromCents, toCents } from "@/lib/utils/currency";

export interface SavingsCapacityInput {
  monthlyAllowance: number | string;
  totalIncome: number | string;
  totalExpense: number | string;
  targetSavings?: number | string;
}

export interface SavingsCapacityResult {
  effectiveIncome: number;
  incomeSource: "recorded_income" | "monthly_allowance" | "none";
  actualNetCashFlow: number;
  projectedSurplus: number;
  recommendedSafeSavings: number;
  targetSavings: number | null;
  isTargetFeasible: boolean | null;
  gapToTarget: number | null;
  assumptions: string[];
}

/**
 * Menghitung kapasitas tabungan secara deterministik di backend menggunakan
 * integer sen. Jika belum ada pemasukan tercatat pada periode tersebut,
 * memakai patokan uang saku bulanan dari profil pengguna.
 */
export function calculateSavingsCapacity(
  input: SavingsCapacityInput
): SavingsCapacityResult {
  const allowanceCents = Math.max(0, toCents(input.monthlyAllowance));
  const incomeCents = Math.max(0, toCents(input.totalIncome));
  const expenseCents = Math.max(0, toCents(input.totalExpense));

  const incomeSource: SavingsCapacityResult["incomeSource"] =
    incomeCents > 0
      ? "recorded_income"
      : allowanceCents > 0
        ? "monthly_allowance"
        : "none";

  const effectiveIncomeCents =
    incomeSource === "recorded_income"
      ? incomeCents
      : incomeSource === "monthly_allowance"
        ? allowanceCents
        : 0;

  const actualNetCashFlowCents = incomeCents - expenseCents;
  const projectedSurplusCents = effectiveIncomeCents - expenseCents;

  // Aturan aman konservatif: 70% dari surplus positif untuk tabungan,
  // 30% disisakan sebagai dana cadangan tak terduga bulan berjalan.
  const recommendedSafeSavingsCents =
    projectedSurplusCents > 0 ? Math.floor((projectedSurplusCents * 70) / 100) : 0;

  const assumptions: string[] = [];
  if (incomeSource === "recorded_income") {
    assumptions.push(
      `Perhitungan memakai total pemasukan tercatat sebesar ${formatRupiah(
        fromCents(incomeCents)
      )}.`
    );
  } else if (incomeSource === "monthly_allowance") {
    assumptions.push(
      `Belum ada pemasukan tercatat, sehingga memakai patokan uang saku profil sebesar ${formatRupiah(
        fromCents(allowanceCents)
      )}.`
    );
  } else {
    assumptions.push(
      "Belum ada pemasukan tercatat maupun patokan uang saku pada profil."
    );
  }

  assumptions.push(
    "Rekomendasi tabungan aman dihitung 70% dari surplus, menyisakan 30% sebagai cadangan darurat."
  );

  let targetSavings: number | null = null;
  let isTargetFeasible: boolean | null = null;
  let gapToTarget: number | null = null;

  if (input.targetSavings !== undefined) {
    const targetCents = Math.max(0, toCents(input.targetSavings));
    targetSavings = fromCents(targetCents);
    isTargetFeasible = recommendedSafeSavingsCents >= targetCents;
    gapToTarget = fromCents(
      isTargetFeasible ? 0 : targetCents - recommendedSafeSavingsCents
    );

    if (isTargetFeasible) {
      assumptions.push(
        `Target tabungan ${formatRupiah(
          targetSavings
        )} realistis dicapai berdasarkan kapasitas aman ${formatRupiah(
          fromCents(recommendedSafeSavingsCents)
        )}.`
      );
    } else {
      assumptions.push(
        `Target tabungan ${formatRupiah(
          targetSavings
        )} masih kekurangan ${formatRupiah(
          gapToTarget
        )} dari kapasitas aman saat ini.`
      );
    }
  }

  return {
    effectiveIncome: fromCents(effectiveIncomeCents),
    incomeSource,
    actualNetCashFlow: fromCents(actualNetCashFlowCents),
    projectedSurplus: fromCents(projectedSurplusCents),
    recommendedSafeSavings: fromCents(recommendedSafeSavingsCents),
    targetSavings,
    isTargetFeasible,
    gapToTarget,
    assumptions,
  };
}
