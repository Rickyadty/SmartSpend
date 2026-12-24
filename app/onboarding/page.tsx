import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/server/auth/session";
import { getOrCreateUserProfile } from "@/server/services/profile";
import { ProfileForm } from "@/components/profile/profile-form";
import { SignOutButton } from "@/components/auth/signout-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { FadeIn } from "@/components/ui/motion";

export const metadata: Metadata = {
  title: "Profil Awal | SmartSpend",
};

function OnboardingSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-4 py-6" aria-busy="true">
        <div className="h-7 w-56 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
        <div className="h-4 w-72 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
        <div className="h-11 w-full animate-pulse rounded-[12px] bg-[#d4d8e5]" />
        <div className="h-11 w-full animate-pulse rounded-[12px] bg-[#d4d8e5]" />
        <div className="h-11 w-full animate-pulse rounded-[12px] bg-[#d4d8e5]" />
      </CardContent>
    </Card>
  );
}

async function OnboardingGate() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk");
  }

  const profile = await getOrCreateUserProfile(user);
  if (profile.onboarding_completed) {
    redirect("/dashboard");
  }

  return (
    <FadeIn y={16}>
      <Card>
        <CardHeader>
          <h1 className="text-[24px] font-bold leading-snug text-[var(--text)]">
            Lengkapi Profil Awal
          </h1>
          <CardDescription>
            Data ini menjadi patokan dasar saat Anda memantau sisa dana dan
            menyusun budget bulanan. Anda bisa mengubahnya kapan saja di
            Pengaturan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            mode="onboarding"
            initialName={profile.full_name}
            initialAllowance={profile.monthly_allowance}
          />
        </CardContent>
        <CardFooter className="justify-between border-t border-[#cfd3e1] pt-4 text-[14px] text-[var(--text-muted)]">
          <span className="truncate">{user.email}</span>
          <SignOutButton variant="ghost" size="sm" />
        </CardFooter>
      </Card>
    </FadeIn>
  );
}

export default function OnboardingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="mx-auto flex w-full max-w-lg items-center px-4 py-5">
        <FadeIn y={-8}>
          <span className="text-[20px] font-bold tracking-tight text-[var(--text)]">
            SmartSpend
          </span>
        </FadeIn>
      </header>
      <main className="mx-auto w-full max-w-lg px-4 pb-12 pt-4">
        <Suspense fallback={<OnboardingSkeleton />}>
          <OnboardingGate />
        </Suspense>
      </main>
    </div>
  );
}
