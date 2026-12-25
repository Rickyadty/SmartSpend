"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Wallet,
  XCircle,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  FadeIn,
  SOFT_EASE,
  SOFT_SPRING,
  StaggerItem,
  StaggerList,
} from "@/components/ui/motion";

// Data ilustrasi untuk halaman depan, bukan data pengguna.
const usulan = [
  { kategori: "Makan", dari: "Rp600.000", ke: "Rp550.000" },
  { kategori: "Transportasi", dari: "Rp200.000", ke: "Rp250.000" },
];

const arusKas = [
  { label: "Pemasukan", nilai: "Rp1.500.000" },
  { label: "Pengeluaran", nilai: "Rp1.120.000" },
  { label: "Arus kas bersih", nilai: "Rp380.000" },
];

type DemoStatus = "pending" | "approved" | "rejected";

const STATUS_DISPLAY: Record<
  DemoStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Menunggu persetujuan",
    className: "text-[var(--text)]",
  },
  approved: {
    label: "Diterapkan (contoh)",
    className: "text-[var(--success)]",
  },
  rejected: {
    label: "Ditolak (contoh)",
    className: "text-[var(--text-muted)]",
  },
};

export function HomeInteractive() {
  const [demoStatus, setDemoStatus] = React.useState<DemoStatus>("pending");
  const statusInfo = STATUS_DISPLAY[demoStatus];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: SOFT_EASE }}
        className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6"
      >
        <span className="text-[20px] font-bold tracking-tight">SmartSpend</span>
        <nav aria-label="Akses akun" className="flex items-center gap-3">
          {/* <motion.div
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            transition={SOFT_SPRING}
          >
            <Link
              href="/masuk"
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Masuk
            </Link>
          </motion.div>
          <motion.div
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            transition={SOFT_SPRING}
          >
            <Link
              href="/daftar"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Buat Akun
            </Link>
          </motion.div> */}
        </nav>
      </motion.header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-8 sm:px-6 sm:pt-16">
        <section className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-14">
          <StaggerList className="space-y-6" delayChildren={0.05} staggerChildren={0.08}>
            <StaggerItem>
              <h1 className="text-[32px] font-bold leading-[1.15] tracking-tight sm:text-[44px]">
                Kelola uang saku dan rencana budget kuliah dengan tenang.
              </h1>
            </StaggerItem>
            <StaggerItem>
              <p className="max-w-xl text-[16px] leading-relaxed text-[var(--text-muted)] sm:text-[18px]">
                SmartSpend membantu mahasiswa mencatat pemasukan dan pengeluaran
                dalam Rupiah, memantau batas kategori, dan meninjau usulan budget
                dari asisten AI sebelum diterapkan.
              </p>
            </StaggerItem>
            <StaggerItem>
              <div className="flex flex-wrap gap-3">
                <motion.div
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SOFT_SPRING}
                >
                  <Link
                    href="/daftar"
                    className={buttonVariants({ variant: "primary", size: "lg" })}
                  >
                    Daftar Sekarang
                  </Link>
                </motion.div>
                <motion.div
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SOFT_SPRING}
                >
                  <Link
                    href="/masuk"
                    className={buttonVariants({ variant: "secondary", size: "lg" })}
                  >
                    Masuk ke Akun
                  </Link>
                </motion.div>
              </div>
            </StaggerItem>
          </StaggerList>

          {/* Fitur utama: simulasi interaktif contoh usulan budget */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={{ y: -3 }}
            transition={{ duration: 0.5, delay: 0.14, ease: SOFT_EASE }}
          >
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <CardTitle className="text-[20px]">
                    Anda yang memutuskan
                  </CardTitle>
                </div>
                <CardDescription>
                  Usulan AI menunggu persetujuan. Budget baru berubah setelah Anda
                  menekan tombol Setujui.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <figure className="neu-inset rounded-[16px] p-4">
                  <figcaption className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--text-muted)]">
                    <span>Contoh usulan budget</span>
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={demoStatus}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2, ease: SOFT_EASE }}
                        className={`inline-flex items-center gap-1.5 font-semibold ${statusInfo.className}`}
                        aria-live="polite"
                      >
                        {demoStatus === "approved" && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {demoStatus === "rejected" && (
                          <XCircle
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {statusInfo.label}
                      </motion.span>
                    </AnimatePresence>
                  </figcaption>
                  <ul className="mt-4 space-y-3">
                    {usulan.map((u, idx) => (
                      <motion.li
                        key={u.kategori}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{
                          opacity: demoStatus === "rejected" ? 0.65 : 1,
                          x: 0,
                          backgroundColor:
                            demoStatus === "approved"
                              ? "rgba(23, 102, 58, 0.1)"
                              : "rgba(23, 102, 58, 0)",
                        }}
                        transition={{
                          duration: 0.28,
                          delay: demoStatus === "pending" ? 0.18 + idx * 0.06 : 0,
                          ease: SOFT_EASE,
                        }}
                        className="flex flex-wrap items-baseline justify-between gap-x-4 rounded-[10px] px-2.5 py-2"
                      >
                        <span className="text-[15px] font-medium">
                          {u.kategori}
                        </span>
                        <span className="text-[15px] tabular-nums">
                          <span className="sr-only">dari </span>
                          <s className="text-[var(--text-muted)]">{u.dari}</s>
                          <span className="sr-only"> menjadi </span>
                          <strong className="ml-3">{u.ke}</strong>
                        </span>
                      </motion.li>
                    ))}
                  </ul>
                </figure>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <AnimatePresence mode="wait">
                    {demoStatus === "pending" ? (
                      <motion.div
                        key="actions"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: SOFT_EASE }}
                        className="flex flex-wrap gap-2"
                      >
                        <motion.div
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.96 }}
                          transition={SOFT_SPRING}
                        >
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => setDemoStatus("approved")}
                          >
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            Coba Setujui
                          </Button>
                        </motion.div>
                        <motion.div
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.96 }}
                          transition={SOFT_SPRING}
                        >
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => setDemoStatus("rejected")}
                          >
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            Coba Tolak
                          </Button>
                        </motion.div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="reset"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: SOFT_EASE }}
                      >
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setDemoStatus("pending")}
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          Ulangi contoh
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <span className="text-[12px] text-[var(--text-muted)]">
                    Simulasi contoh, bukan data akun.
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </section>

        <section className="mt-16 grid gap-10 sm:mt-24 lg:grid-cols-[2fr_1fr] lg:gap-14">
          <FadeIn inView>
            <h2 className="flex items-center gap-3 text-[22px] font-bold">
              <Wallet className="h-6 w-6 shrink-0" aria-hidden="true" />
              Hitungan Rupiah akurat
            </h2>
            <p className="mt-2 max-w-xl leading-relaxed text-[var(--text-muted)]">
              Total pemasukan, pengeluaran, dan arus kas bersih dihitung
              langsung oleh server dari catatan Anda.
            </p>
            <StaggerList
              inView
              delayChildren={0.05}
              staggerChildren={0.07}
              className="mt-5"
            >
              <dl
                aria-label="Contoh ringkasan arus kas"
                className="neu-inset grid gap-4 rounded-[16px] p-5 sm:grid-cols-3"
              >
                {arusKas.map((a) => (
                  <StaggerItem key={a.label}>
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={SOFT_SPRING}
                      className="rounded-[12px] p-1"
                    >
                      <dt className="text-[13px] text-[var(--text-muted)]">
                        {a.label}
                      </dt>
                      <dd className="mt-1 text-[22px] font-bold tabular-nums">
                        {a.nilai}
                      </dd>
                    </motion.div>
                  </StaggerItem>
                ))}
              </dl>
            </StaggerList>
            <p className="mt-2 text-[13px] text-[var(--text-muted)]">
              Angka di atas hanya contoh.
            </p>
          </FadeIn>

          <FadeIn inView delay={0.12} className="lg:self-center">
            <SlidersHorizontal className="h-6 w-6" aria-hidden="true" />
            <h2 className="mt-3 text-[18px] font-bold">
              Tetap berjalan tanpa AI
            </h2>
            <p className="mt-2 leading-relaxed text-[var(--text-muted)]">
              Pencatatan transaksi, pengelolaan kategori, dan pemantauan budget
              tidak bergantung pada ketersediaan model AI.
            </p>
          </FadeIn>
        </section>
      </main>
    </div>
  );
}
