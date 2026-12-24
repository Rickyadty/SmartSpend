"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { registerSchema, type RegisterInput } from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SOFT_EASE,
  SOFT_SPRING,
  StaggerItem,
  StaggerList,
} from "@/components/ui/motion";

function translateRegisterError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.";
  }
  if (lower.includes("password")) {
    return "Kata sandi belum memenuhi syarat keamanan minimal 8 karakter.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Terlalu banyak percobaan pendaftaran. Tunggu beberapa saat lalu coba lagi.";
  }
  return "Gagal membuat akun. Periksa data Anda dan coba lagi.";
}

export function RegisterForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = React.useState<
    string | null
  >(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirm_password: "",
    },
  });

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);
    setConfirmationMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email.trim(),
        password: values.password,
        options: {
          data: {
            full_name: values.full_name.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });

      if (error) {
        setServerError(translateRegisterError(error.message));
        return;
      }

      if (data.session) {
        router.push("/onboarding");
        router.refresh();
        return;
      }

      setConfirmationMessage(
        "Akun berhasil dibuat. Silakan buka tautan konfirmasi di email Anda, lalu masuk ke SmartSpend."
      );
    } catch {
      setServerError(
        "Tidak dapat terhubung ke layanan autentikasi. Pastikan konfigurasi Supabase sudah benar."
      );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, ease: SOFT_EASE }}
    >
      <Card>
        <CardHeader>
          <h1 className="text-[24px] font-bold leading-snug text-[var(--text)]">
            Daftar Akun SmartSpend
          </h1>
          <CardDescription>
            Mulai catat uang saku, pengeluaran, dan budget kategori Anda.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <AnimatePresence>
            {serverError && (
              <motion.div
                key="register-server-error"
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
            {confirmationMessage && (
              <motion.div
                key="register-confirmation"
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
                <span>{confirmationMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <StaggerList
              className="space-y-4"
              delayChildren={0.04}
              staggerChildren={0.05}
            >
              <StaggerItem className="space-y-1.5">
                <Label htmlFor="register-full-name">Nama Tampilan</Label>
                <Input
                  id="register-full-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Contoh: Dina Pratama"
                  aria-invalid={Boolean(errors.full_name)}
                  aria-describedby={
                    errors.full_name ? "register-full-name-error" : undefined
                  }
                  {...register("full_name")}
                />
                <AnimatePresence>
                  {errors.full_name && (
                    <motion.p
                      key="register-full-name-error"
                      id="register-full-name-error"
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
                <Label htmlFor="register-email">Email</Label>
                <Input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@kampus.ac.id"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "register-email-error" : undefined
                  }
                  {...register("email")}
                />
                <AnimatePresence>
                  {errors.email && (
                    <motion.p
                      key="register-email-error"
                      id="register-email-error"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: SOFT_EASE }}
                      className="text-[14px] font-medium text-[var(--danger)]"
                    >
                      {errors.email.message}
                    </motion.p>
                  )}
                </AnimatePresence>
              </StaggerItem>

              <StaggerItem className="space-y-1.5">
                <Label htmlFor="register-password">Kata Sandi</Label>
                <div className="relative">
                  <Input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimal 8 karakter"
                    className="pr-12"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password ? "register-password-error" : undefined
                    }
                    {...register("password")}
                  />
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    transition={SOFT_SPRING}
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-r-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={showPassword ? "eye-off" : "eye"}
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.85 }}
                        transition={{ duration: 0.14, ease: SOFT_EASE }}
                        className="flex items-center justify-center"
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-5 w-5" aria-hidden="true" />
                        )}
                      </motion.span>
                    </AnimatePresence>
                  </motion.button>
                </div>
                <AnimatePresence>
                  {errors.password && (
                    <motion.p
                      key="register-password-error"
                      id="register-password-error"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: SOFT_EASE }}
                      className="text-[14px] font-medium text-[var(--danger)]"
                    >
                      {errors.password.message}
                    </motion.p>
                  )}
                </AnimatePresence>
              </StaggerItem>

              <StaggerItem className="space-y-1.5">
                <Label htmlFor="register-confirm-password">
                  Konfirmasi Kata Sandi
                </Label>
                <Input
                  id="register-confirm-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi"
                  aria-invalid={Boolean(errors.confirm_password)}
                  aria-describedby={
                    errors.confirm_password
                      ? "register-confirm-password-error"
                      : undefined
                  }
                  {...register("confirm_password")}
                />
                <AnimatePresence>
                  {errors.confirm_password && (
                    <motion.p
                      key="register-confirm-password-error"
                      id="register-confirm-password-error"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: SOFT_EASE }}
                      className="text-[14px] font-medium text-[var(--danger)]"
                    >
                      {errors.confirm_password.message}
                    </motion.p>
                  )}
                </AnimatePresence>
              </StaggerItem>

              <StaggerItem>
                <motion.div
                  whileHover={isSubmitting ? undefined : { y: -1 }}
                  whileTap={isSubmitting ? undefined : { scale: 0.98 }}
                  transition={SOFT_SPRING}
                >
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2
                          className="h-5 w-5 animate-spin"
                          aria-hidden="true"
                        />
                        Membuat Akun...
                      </>
                    ) : (
                      "Buat Akun"
                    )}
                  </Button>
                </motion.div>
              </StaggerItem>
            </StaggerList>
          </form>
        </CardContent>

        <CardFooter className="justify-center text-[14px] text-[var(--text-muted)]">
          <span>Sudah punya akun?</span>
          <Link
            href="/masuk"
            className="font-semibold text-[var(--text)] underline underline-offset-4"
          >
            Masuk
          </Link>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
