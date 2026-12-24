"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LogOut, Loader2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { SOFT_SPRING } from "@/components/ui/motion";

export interface SignOutButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  label?: string;
}

export function SignOutButton({
  variant = "secondary",
  size = "default",
  className,
  label = "Keluar",
}: SignOutButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = React.useState(false);

  const handleSignOut = async () => {
    setIsLoading(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      try {
        const supabase = createBrowserSupabaseClient();
        await supabase.auth.signOut();
      } catch {
        // Mengabaikan error klien bila sesi sudah dihapus di server.
      }
      router.push("/masuk");
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      whileHover={isLoading ? undefined : { y: -1 }}
      whileTap={isLoading ? undefined : { scale: 0.97 }}
      transition={SOFT_SPRING}
      className={className?.includes("w-full") ? "w-full" : "inline-block"}
    >
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleSignOut}
        disabled={isLoading}
        className={className}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="h-4 w-4" aria-hidden="true" />
        )}
        {isLoading ? "Keluar..." : label}
      </Button>
    </motion.div>
  );
}
