"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { formatRupiah } from "@/lib/utils/currency";
import { profileSchema, type ProfileInput } from "@/lib/validations/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SOFT_EASE,
  SOFT_SPRING,
  StaggerItem,
  StaggerList,
} from "@/components/ui/motion";

export interface ProfileFormProps {
  mode: "onboarding" | "settings";
  initialName: string;
  initialAllowance: number;
}

export function ProfileForm({
  mode,
  initialName,
  initialAllowance,
}: ProfileFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(
    null
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: initialName,
      monthly_allowance: initialAllowance,
    },
  });

  const watchedAllowance = useWatch({
    control,
    name: "monthly_allowance",
  });

  const previewText = React.useMemo(() => {
    if (
      typeof watchedAllowance !== "number" ||
      !Number.isFinite(watchedAllowance) ||
      watchedAllowance < 0
    ) {
      return null;
    }
    return formatRupiah(watchedAllowance);
  }, [watchedAllowance]);

  const onSubmit = async (values: ProfileInput) => {
    setServerError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setServerError(
          data.error ?? "Gagal menyimpan profil. Silakan coba lagi."
        );
        return;
      }

      if (mode === "onboarding") {
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setSuccessMessage("Profil keuangan berhasil disimpan.");
      router.refresh();
    } catch {
      setServerError(
        "Koneksi bermasalah saat menyimpan profil. Silakan coba lagi."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <StaggerList
        className="space-y-4"
        delayChildren={0.04}
        staggerChildren={0.05}
      >
        <AnimatePresence>
          {serverError && (
            <motion.div
              key="profile-server-error"
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: SOFT_EASE }}
              className="flex items-start gap-2.5 rounded-[12px] border border-[var(--danger)] bg-[#f2dadb] p-3 text-[14px] text-[var(--danger)]"
            >
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              <span>{serverError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {successMessage && (
            <motion.div
              key="profile-success-message"
              role="status"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: SOFT_EASE }}
              className="flex items-start gap-2.5 rounded-[12px] border border-[var(--success)] bg-[#d9ebe1] p-3 text-[14px] text-[var(--success)]"
            >
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              <span>{successMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <StaggerItem className="space-y-1.5">
          <Label htmlFor="profile-full-name">Nama Tampilan</Label>
          <Input
            id="profile-full-name"
            type="text"
            autoComplete="name"
            placeholder="Nama panggilan atau nama lengkap"
            aria-invalid={Boolean(errors.full_name)}
            aria-describedby={
              errors.full_name ? "profile-full-name-error" : undefined
            }
            {...register("full_name")}
          />
          <AnimatePresence>
            {errors.full_name && (
              <motion.p
                key="profile-full-name-error"
                id="profile-full-name-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--danger)]"
              >
                {errors.full_name.message}
              </motion.p>
            )}
          </AnimatePresence>
        </StaggerItem>

        <StaggerItem className="space-y-1.5">
          <Label htmlFor="profile-monthly-allowance">
            Uang Saku / Pemasukan Bulanan (Rp)
          </Label>
          <Input
            id="profile-monthly-allowance"
            type="number"
            inputMode="numeric"
            min={0}
            step={1000}
            placeholder="Contoh: 2500000"
            className="tabular-nums"
            aria-invalid={Boolean(errors.monthly_allowance)}
            aria-describedby={
              errors.monthly_allowance
                ? "profile-monthly-allowance-error"
                : "profile-monthly-allowance-help"
            }
            {...register("monthly_allowance", {
              valueAsNumber: true,
            })}
          />
          {previewText ? (
            <motion.p
              key={previewText}
              id="profile-monthly-allowance-help"
              initial={{ opacity: 0.65, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: SOFT_EASE }}
              className="text-[14px] font-medium text-[var(--text-muted)] tabular-nums"
            >
              Pratinjau: {previewText}
            </motion.p>
          ) : (
            <p
              id="profile-monthly-allowance-help"
              className="text-[14px] text-[var(--text-muted)]"
            >
              Isi perkiraan uang saku atau pemasukan rutin tiap bulan dalam
              Rupiah.
            </p>
          )}
          <AnimatePresence>
            {errors.monthly_allowance && (
              <motion.p
                key="profile-monthly-allowance-error"
                id="profile-monthly-allowance-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: SOFT_EASE }}
                className="text-[14px] font-medium text-[var(--danger)]"
              >
                {errors.monthly_allowance.message}
              </motion.p>
            )}
          </AnimatePresence>
        </StaggerItem>

        <StaggerItem>
          <motion.div
            whileHover={isSubmitting ? undefined : { y: -1 }}
            whileTap={isSubmitting ? undefined : { scale: 0.98 }}
            transition={SOFT_SPRING}
            className={mode === "onboarding" ? "w-full" : "inline-block"}
          >
            <Button
              type="submit"
              disabled={isSubmitting}
              className={mode === "onboarding" ? "w-full" : ""}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  Menyimpan...
                </>
              ) : mode === "onboarding" ? (
                "Simpan dan Lanjut ke Dashboard"
              ) : (
                "Simpan Perubahan"
              )}
            </Button>
          </motion.div>
        </StaggerItem>
      </StaggerList>
    </form>
  );
}
