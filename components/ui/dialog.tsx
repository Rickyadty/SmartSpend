"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { SOFT_EASE, SOFT_SPRING } from "@/components/ui/motion";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  className,
  children,
}: DialogProps) {
  const titleId = React.useId();
  const descriptionId = React.useId();

  React.useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: SOFT_EASE }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1f4d]/45 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: SOFT_EASE }}
        className={cn(
          "neu-raised max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[16px] p-5",
          className
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id={titleId}
              className="text-[20px] font-bold leading-snug text-[var(--text)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="text-[14px] text-[var(--text-muted)]"
              >
                {description}
              </p>
            )}
          </div>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.94 }}
            transition={SOFT_SPRING}
            onClick={onClose}
            aria-label="Tutup dialog"
            className="neu-raised-sm flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-[var(--text)] hover:bg-[#d8dbe8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </motion.button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}
