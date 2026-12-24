"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, AlertCircle, Loader2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { sanitizeRedirectPath } from "@/lib/supabase/route-rules";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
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

function translateLoginError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi tidak sesuai.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Silakan cek kotak masuk Anda.";
  }
  if (lower.includes("too many requests") || lower.includes("rate limit")) {
    return "Terlalu banyak percobaan masuk. Tunggu beberapa saat lalu coba lagi.";
  }
  return "Gagal masuk ke akun. Periksa koneksi dan coba lagi.";
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(() =>
    searchParams.get("error") === "auth_callback"
      ? "Tautan verifikasi tidak valid atau sudah kedaluwarsa. Silakan masuk kembali."
      : null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email.trim(),
        password: values.password,
      });

      if (error) {
        setServerError(translateLoginError(error.message));
        return;
      }

      const nextPath = sanitizeRedirectPath(
        searchParams.get("next"),
        "/dashboard"
      );
      router.push(nextPath);
      router.refresh();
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
            Masuk ke SmartSpend
          </h1>
          <CardDescription>
            Gunakan email dan kata sandi akun mahasiswa Anda.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <AnimatePresence>
            {serverError && (
              <motion.div
                key="login-server-error"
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

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <StaggerList
              className="space-y-4"
              delayChildren={0.04}
              staggerChildren={0.05}
            >
              <StaggerItem className="space-y-1.5">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@kampus.ac.id"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "login-email-error" : undefined
                  }
                  {...register("email")}
                />
                <AnimatePresence>
                  {errors.email && (
                    <motion.p
                      key="login-email-error"
                      id="login-email-error"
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
                <Label htmlFor="login-password">Kata Sandi</Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi"
                    className="pr-12"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password ? "login-password-error" : undefined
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
                      key="login-password-error"
                      id="login-password-error"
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
                        Memproses...
                      </>
                    ) : (
                      "Masuk"
                    )}
                  </Button>
                </motion.div>
              </StaggerItem>
            </StaggerList>
          </form>
        </CardContent>

        <CardFooter className="justify-center text-[14px] text-[var(--text-muted)]">
          <span>Belum punya akun?</span>
          <Link
            href="/daftar"
            className="font-semibold text-[var(--text)] underline underline-offset-4"
          >
            Daftar sekarang
          </Link>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
