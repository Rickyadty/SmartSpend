"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { SOFT_EASE, SOFT_SPRING } from "@/components/ui/motion";

export function AuthHeader() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: SOFT_EASE }}
      className="mx-auto flex w-full max-w-md items-center justify-between px-4 py-5 sm:max-w-lg"
    >
      <motion.div
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.97 }}
        transition={SOFT_SPRING}
      >
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-[12px] px-2 text-[20px] font-bold tracking-tight text-[var(--text)] hover:bg-[#d8dbe8]"
        >
          SmartSpend
        </Link>
      </motion.div>
      <motion.div
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.97 }}
        transition={SOFT_SPRING}
      >
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-[12px] px-3 text-[14px] font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          Beranda
        </Link>
      </motion.div>
    </motion.header>
  );
}
