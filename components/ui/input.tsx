import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "neu-input min-h-11 w-full px-3.5 py-2.5 text-[16px] placeholder:text-[var(--text-muted)] disabled:opacity-60 aria-[invalid=true]:border-[var(--danger)]",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";
