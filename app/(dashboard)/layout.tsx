import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/server/auth/session";
import { getOrCreateUserProfile } from "@/server/services/profile";
import { AppShell } from "@/components/layout/app-shell";

function ShellLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--bg)] p-6" aria-busy="true">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-8 w-44 animate-pulse rounded-[8px] bg-[#d4d8e5]" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-28 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
          <div className="h-28 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
          <div className="h-28 animate-pulse rounded-[16px] bg-[#d4d8e5]" />
        </div>
      </div>
    </div>
  );
}

async function ProtectedLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk");
  }

  const profile = await getOrCreateUserProfile(user);
  if (!profile.onboarding_completed) {
    redirect("/onboarding");
  }

  return (
    <AppShell profile={profile} email={user.email ?? ""}>
      {children}
    </AppShell>
  );
}

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<ShellLoadingSkeleton />}>
      <ProtectedLayoutContent>{children}</ProtectedLayoutContent>
    </Suspense>
  );
}
