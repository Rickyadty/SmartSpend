import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Masuk | SmartSpend",
};

function LoginFormSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-4 py-6" aria-busy="true">
        <div className="h-7 w-48 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
        <div className="h-4 w-64 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
        <div className="h-11 w-full animate-pulse rounded-[12px] bg-[#d4d8e5]" />
        <div className="h-11 w-full animate-pulse rounded-[12px] bg-[#d4d8e5]" />
        <div className="h-11 w-full animate-pulse rounded-[12px] bg-[#d4d8e5]" />
      </CardContent>
    </Card>
  );
}

export default function MasukPage() {
  return (
    <Suspense fallback={<LoginFormSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}
