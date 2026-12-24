"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGroup, motion } from "framer-motion";
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  MessageSquareText,
  ClipboardCheck,
  Settings,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatRupiah } from "@/lib/utils/currency";
import type { UserProfile } from "@/types/database";
import { buttonVariants } from "@/components/ui/button";
import { SOFT_SPRING } from "@/components/ui/motion";
import { SignOutButton } from "@/components/auth/signout-button";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  showInMobileBar?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    shortLabel: "Ringkas",
    icon: LayoutDashboard,
    showInMobileBar: true,
  },
  {
    href: "/transactions",
    label: "Transaksi",
    shortLabel: "Transaksi",
    icon: ArrowLeftRight,
    showInMobileBar: true,
  },
  {
    href: "/budgets",
    label: "Budget",
    shortLabel: "Budget",
    icon: PieChart,
    showInMobileBar: true,
  },
  {
    href: "/assistant",
    label: "SmartSpend AI",
    shortLabel: "AI",
    icon: MessageSquareText,
    showInMobileBar: true,
  },
  {
    href: "/approvals",
    label: "Persetujuan",
    shortLabel: "Setujui",
    icon: ClipboardCheck,
    showInMobileBar: true,
  },
  {
    href: "/settings",
    label: "Pengaturan",
    shortLabel: "Profil",
    icon: Settings,
    showInMobileBar: false,
  },
];

export interface AppShellProps {
  profile: UserProfile;
  email: string;
  children: React.ReactNode;
}

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ profile, email, children }: AppShellProps) {
  const pathname = usePathname();
  const displayName = profile.full_name.trim() || "Mahasiswa";

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] md:flex">
      {/* Sidebar Tablet & Desktop */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-[#cfd3e1] md:bg-[var(--bg)] md:p-4">
        <div className="mb-5 px-2 pt-1">
          <Link
            href="/dashboard"
            className="text-[20px] font-bold tracking-tight text-[var(--text)]"
          >
            SmartSpend
          </Link>
        </div>

        <motion.div
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          transition={SOFT_SPRING}
          className="mb-5"
        >
          <Link
            href="/transactions?tambah=1"
            className={buttonVariants({
              variant: "primary",
              className: "w-full",
            })}
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            Tambah Transaksi
          </Link>
        </motion.div>

        <LayoutGroup id="desktop-nav">
          <nav aria-label="Navigasi utama" className="flex-1 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-11 items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] font-semibold transition-colors",
                    active
                      ? "text-[var(--text)]"
                      : "text-[var(--text-muted)] hover:bg-[#d8dbe8] hover:text-[var(--text)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-active"
                      aria-hidden="true"
                      transition={SOFT_SPRING}
                      className="neu-inset pointer-events-none absolute inset-0 rounded-[12px]"
                    />
                  )}
                  <Icon
                    className="relative z-10 h-5 w-5 shrink-0"
                    aria-hidden={true}
                  />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </LayoutGroup>

        <div className="mt-4 space-y-3 rounded-[16px] p-3 neu-raised-sm">
          <div className="min-w-0">
            <p className="truncate text-[14px] font-bold text-[var(--text)]">
              {displayName}
            </p>
            <p className="truncate text-[12px] text-[var(--text-muted)]">
              {email}
            </p>
            <p className="mt-1 text-[13px] font-semibold text-[var(--text-muted)] tabular-nums">
              Uang saku: {formatRupiah(profile.monthly_allowance)}
            </p>
          </div>
          <SignOutButton
            variant="secondary"
            size="sm"
            className="w-full"
          />
        </div>
      </aside>

      {/* Mobile Top Header */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[#cfd3e1] bg-[var(--bg)] px-4 py-3 md:hidden">
          <Link
            href="/dashboard"
            className="text-[18px] font-bold tracking-tight text-[var(--text)]"
          >
            SmartSpend
          </Link>
          <div className="flex items-center gap-2">
            <motion.div
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={SOFT_SPRING}
            >
              <Link
                href="/transactions?tambah=1"
                className={buttonVariants({
                  variant: "primary",
                  size: "sm",
                  className: "px-3",
                })}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah
              </Link>
            </motion.div>
            <motion.div
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={SOFT_SPRING}
            >
              <Link
                href="/settings"
                aria-label="Pengaturan profil"
                aria-current={
                  isRouteActive(pathname, "/settings") ? "page" : undefined
                }
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-[12px]",
                  isRouteActive(pathname, "/settings")
                    ? "neu-inset text-[var(--text)]"
                    : "neu-raised-sm text-[var(--text)]"
                )}
              >
                <Settings className="h-5 w-5" aria-hidden="true" />
              </Link>
            </motion.div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-10 md:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <LayoutGroup id="mobile-nav">
        <nav
          aria-label="Navigasi bawah"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#cfd3e1] bg-[var(--bg)] px-1 py-1.5 md:hidden"
        >
          {NAV_ITEMS.filter((item) => item.showInMobileBar).map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-[12px] px-1 py-1.5 text-[12px] font-semibold transition-colors",
                  active
                    ? "text-[var(--text)]"
                    : "text-[var(--text-muted)]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-active"
                    aria-hidden="true"
                    transition={SOFT_SPRING}
                    className="neu-inset pointer-events-none absolute inset-0 rounded-[12px]"
                  />
                )}
                <Icon
                  className="relative z-10 h-5 w-5 shrink-0"
                  aria-hidden={true}
                />
                <span className="relative z-10 truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </LayoutGroup>
    </div>
  );
}
