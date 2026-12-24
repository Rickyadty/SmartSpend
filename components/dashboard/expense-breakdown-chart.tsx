"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryExpenseBreakdownItem } from "@/lib/finance/budget-calculations";
import { formatRupiah } from "@/lib/utils/currency";
import { SOFT_EASE } from "@/components/ui/motion";

export interface ExpenseBreakdownChartProps {
  items: CategoryExpenseBreakdownItem[];
}

function formatAxisCompact(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })}jt`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}rb`;
  }
  return String(value);
}

export function ExpenseBreakdownChart({ items }: ExpenseBreakdownChartProps) {
  const prefersReducedMotion = useReducedMotion();
  const chartHeight = Math.max(220, items.length * 48);

  return (
    <AnimatePresence mode="wait">
      {items.length === 0 ? (
        <motion.div
          key="expense-empty"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: SOFT_EASE }}
          className="neu-inset rounded-[12px] p-6 text-center text-[14px] text-[var(--text-muted)]"
        >
          Belum ada pengeluaran pada periode ini.
        </motion.div>
      ) : (
        <motion.div
          key="expense-chart"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: SOFT_EASE }}
          className="space-y-5"
        >
          <div
            className="w-full min-w-0"
            style={{ height: `${chartHeight}px` }}
            role="img"
            aria-label="Grafik batang pengeluaran per kategori dalam Rupiah"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={items}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#cfd3e1" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => formatAxisCompact(v)}
                  tick={{ fill: "#4A5573", fontSize: 12 }}
                  axisLine={{ stroke: "#6B7492" }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category_name"
                  width={130}
                  tick={{ fill: "#0A1F4D", fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => {
                    const numeric = typeof value === "number" ? value : Number(value);
                    return [formatRupiah(Number.isFinite(numeric) ? numeric : 0), "Pengeluaran"];
                  }}
                  contentStyle={{
                    backgroundColor: "#E4E6EF",
                    border: "1px solid #6B7492",
                    borderRadius: "12px",
                    color: "#0A1F4D",
                    fontSize: "14px",
                  }}
                />
                <Bar
                  dataKey="total_amount"
                  fill="#0A1F4D"
                  radius={[0, 8, 8, 0]}
                  barSize={24}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={500}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Ringkasan teks aksesibel sesuai DESIGN.md Bagian 9 */}
          <div className="space-y-2 border-t border-[#cfd3e1] pt-4">
            <h3 className="text-[14px] font-bold text-[var(--text)]">
              Ringkasan Pengeluaran per Kategori
            </h3>
            <ul className="space-y-1.5 text-[14px]">
              {items.map((item, index) => (
                <motion.li
                  key={item.category_id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.26,
                    delay: Math.min(index * 0.04, 0.24),
                    ease: SOFT_EASE,
                  }}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="text-[var(--text)]">
                    <span className="font-semibold">{item.category_name}</span>{" "}
                    <span className="text-[var(--text-muted)]">
                      ({item.transaction_count} transaksi)
                    </span>
                  </span>
                  <span className="font-semibold text-[var(--text)] tabular-nums">
                    {formatRupiah(item.total_amount)} (
                    {item.percentage.toLocaleString("id-ID", {
                      maximumFractionDigits: 1,
                    })}
                    %)
                  </span>
                </motion.li>
              ))}
            </ul>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
