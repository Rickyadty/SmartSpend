import * as React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "framer-motion";
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  MessageSquareText,
  ClipboardCheck,
  Settings,
} from "lucide-react";
import {
  MobileFloatingNav,
  type MobileNavItem,
} from "@/components/layout/mobile-floating-nav";

const NAV_ITEMS: MobileNavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    shortLabel: "Dashboard",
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

function setScrollY(value: number) {
  Object.defineProperty(window, "scrollY", {
    value,
    writable: true,
    configurable: true,
  });
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

function renderNav(pathname = "/dashboard") {
  return render(
    <MotionConfig reducedMotion="always">
      <MobileFloatingNav items={NAV_ITEMS} pathname={pathname} />
    </MotionConfig>
  );
}

describe("MobileFloatingNav", () => {
  beforeEach(() => {
    Object.defineProperty(document.documentElement, "scrollHeight", {
      value: 2000,
      configurable: true,
    });
    Object.defineProperty(window, "innerHeight", {
      value: 800,
      configurable: true,
    });
    Object.defineProperty(window, "scrollY", {
      value: 0,
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "scrollY", {
      value: 0,
      writable: true,
      configurable: true,
    });
  });

  it("renders all 5 mobile links expanded by default and marks active route", () => {
    renderNav("/budgets");

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(5);
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Transaksi" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Budget" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "AI" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Setujui" })).toBeInTheDocument();
  });

  it("collapses into an active pill button when scrolling down past threshold", async () => {
    renderNav("/transactions");

    setScrollY(120);

    const expandButton = screen.getByRole("button", {
      name: /Buka menu navigasi, halaman aktif: Transaksi/i,
    });
    expect(expandButton).toHaveAttribute("aria-expanded", "false");
    expect(expandButton).toHaveTextContent("Transaksi");
    await waitFor(() => {
      expect(screen.queryAllByRole("link")).toHaveLength(0);
    });
  });

  it("expands back to 5 links when tapping the collapsed pill", async () => {
    const user = userEvent.setup();
    renderNav("/dashboard");

    setScrollY(160);
    const expandButton = screen.getByRole("button", {
      name: /Buka menu navigasi, halaman aktif: Dashboard/i,
    });

    await user.click(expandButton);

    expect(screen.getAllByRole("link")).toHaveLength(5);
    await waitFor(() => {
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });

  it("expands back when scrolling up or returning near top", () => {
    renderNav("/dashboard");

    setScrollY(200);
    expect(screen.getByRole("button")).toBeInTheDocument();

    setScrollY(170);
    expect(screen.getAllByRole("link")).toHaveLength(5);

    setScrollY(220);
    expect(screen.getByRole("button")).toBeInTheDocument();

    setScrollY(10);
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });

  it("displays Profil when collapsed on /settings", () => {
    renderNav("/settings");

    setScrollY(140);

    const expandButton = screen.getByRole("button", {
      name: /Buka menu navigasi, halaman aktif: Pengaturan/i,
    });
    expect(expandButton).toHaveTextContent("Profil");
  });
});
