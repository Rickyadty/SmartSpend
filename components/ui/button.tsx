import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "default" | "sm" | "lg" | "icon";

export function buttonVariants({
  variant = "primary",
  size = "default",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-[12px] font-semibold transition-colors whitespace-nowrap select-none disabled:opacity-55 disabled:pointer-events-none";

  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-[var(--text)] text-white hover:bg-[#132c66] active:bg-[#081739]",
    secondary:
      "neu-raised text-[var(--text)] border border-[var(--border)] hover:bg-[#dcdfea] active:shadow-[var(--inset)]",
    danger:
      "neu-raised text-[var(--danger)] border border-[var(--danger)] hover:bg-[#ebd9dd] active:shadow-[var(--inset)]",
    ghost:
      "bg-transparent text-[var(--text)] hover:bg-[#d8dbe8] active:bg-[#cfd3e2]",
  };

  const sizes: Record<ButtonSize, string> = {
    default: "min-h-11 px-4 py-2.5 text-[16px]",
    sm: "min-h-11 px-3 py-2 text-[14px]",
    lg: "min-h-12 px-6 py-3 text-[16px]",
    icon: "min-h-11 min-w-11 p-2",
  };

  return cn(base, variants[variant], sizes[size], className);
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "default", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={buttonVariants({ variant, size, className })}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
