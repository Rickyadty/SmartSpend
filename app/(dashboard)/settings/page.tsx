import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getAuthenticatedUser } from "@/server/auth/session";
import { getOrCreateUserProfile } from "@/server/services/profile";
import { ProfileForm } from "@/components/profile/profile-form";
import { SignOutButton } from "@/components/auth/signout-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FadeIn, StaggerItem, StaggerList } from "@/components/ui/motion";

export const metadata: Metadata = {
  title: "Pengaturan Profil | SmartSpend",
};

function SettingsSkeleton() {
  return (
    <Card aria-busy="true">
      <CardContent className="space-y-4 py-6">
        <div className="h-6 w-48 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
        <div className="h-11 w-full animate-pulse rounded-[12px] bg-[#d4d8e5]" />
        <div className="h-11 w-full animate-pulse rounded-[12px] bg-[#d4d8e5]" />
      </CardContent>
    </Card>
  );
}

async function SettingsContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk");
  }

  const profile = await getOrCreateUserProfile(user);

  return (
    <StaggerList className="space-y-6" delayChildren={0.04} staggerChildren={0.08}>
      <StaggerItem>
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Profil Keuangan</CardTitle>
              <CardDescription>
                Ubah nama tampilan dan perkiraan uang saku atau pemasukan rutin
                bulanan Anda.
              </CardDescription>
            </div>
            <Badge variant="success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Profil aktif
            </Badge>
          </CardHeader>
          <CardContent>
            <p className="text-[14px] text-[var(--text-muted)]">
              Email akun:{" "}
              <span className="font-semibold text-[var(--text)]">
                {user.email}
              </span>
            </p>
            <div className="pt-2">
              <ProfileForm
                mode="settings"
                initialName={profile.full_name}
                initialAllowance={profile.monthly_allowance}
              />
            </div>
          </CardContent>
        </Card>
      </StaggerItem>

      <StaggerItem>
        <Card>
          <CardHeader>
            <CardTitle>Sesi Akun</CardTitle>
            <CardDescription>
              Keluar dari perangkat ini jika Anda memakai komputer bersama.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SignOutButton variant="danger" label="Keluar dari Akun" />
          </CardContent>
        </Card>
      </StaggerItem>
    </StaggerList>
  );
}

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <FadeIn y={10}>
        <h1 className="text-[28px] font-bold leading-tight text-[var(--text)]">
          Pengaturan
        </h1>
        <p className="mt-1 text-[16px] text-[var(--text-muted)]">
          Kelola informasi profil dan sesi akun SmartSpend Anda.
        </p>
      </FadeIn>
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}
