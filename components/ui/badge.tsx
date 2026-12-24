import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeVariant =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "pending";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_STYLES: Record<BadgeVariant, string> = {
  neutral: "bg-[#d6dae8] text-[var(--text)] border border-[var(--border)]",
  success: "bg-[#d9ebe1] text-[var(--success)] border border-[var(--success)]",
  warning: "bg-[#f2e5ce] text-[var(--warning)] border border-[var(--warning)]",
  danger: "bg-[#f2dadb] text-[var(--danger)] border border-[var(--danger)]",
  pending: "bg-[#dce2f4] text-[var(--text)] border border-[var(--text)]",
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[12px] px-2.5 py-1 text-[14px] font-semibold leading-none",
        BADGE_STYLES[variant],
        className
      )}
      {...props}
    />
  );
}
