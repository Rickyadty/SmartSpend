import { AuthHeader } from "@/components/auth/auth-header";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <AuthHeader />
      <main className="mx-auto flex w-full max-w-md flex-col justify-center px-4 pb-12 pt-4 sm:max-w-lg">
        {children}
      </main>
    </div>
  );
}
