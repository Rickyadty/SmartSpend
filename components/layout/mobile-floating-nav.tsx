"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { cn } from "@/lib/utils/cn";
import { SOFT_EASE } from "@/components/ui/motion";

export interface MobileNavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  showInMobileBar?: boolean;
}

export interface MobileFloatingNavProps {
  items: MobileNavItem[];
  pathname: string;
}

const PILL_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileFloatingNav({ items, pathname }: MobileFloatingNavProps) {
  const [collapsedPathname, setCollapsedPathname] = React.useState<
    string | null
  >(null);
  const isCollapsed = collapsedPathname === pathname;
  const collapsedRef = React.useRef(false);
  const lastYRef = React.useRef(0);
  const anchorYRef = React.useRef(0);
  const directionRef = React.useRef<"up" | "down" | null>(null);

  const mobileItems = React.useMemo(
    () => items.filter((item) => item.showInMobileBar),
    [items]
  );

  const activeItem =
    items.find((item) => isRouteActive(pathname, item.href)) ?? mobileItems[0];

  React.useEffect(() => {
    const initialY = Math.max(0, window.scrollY);
    lastYRef.current = initialY;
    anchorYRef.current = initialY;
    directionRef.current = null;
    collapsedRef.current = false;

    const onScroll = () => {
      if (
        typeof window.matchMedia === "function" &&
        window.matchMedia("(min-width: 768px)").matches
      ) {
        return;
      }

      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastYRef.current;

      if (currentY <= 24) {
        if (collapsedRef.current) {
          collapsedRef.current = false;
          setCollapsedPathname(null);
        }
        anchorYRef.current = currentY;
        directionRef.current = null;
        lastYRef.current = currentY;
        return;
      }

      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0 && currentY >= maxScroll - 4 && delta < 0) {
        lastYRef.current = currentY;
        return;
      }

      if (delta === 0) {
        return;
      }

      const nextDirection = delta > 0 ? "down" : "up";
      if (directionRef.current !== nextDirection) {
        directionRef.current = nextDirection;
        anchorYRef.current = lastYRef.current;
      }

      const distance = Math.abs(currentY - anchorYRef.current);

      if (
        nextDirection === "down" &&
        currentY > 56 &&
        distance >= 24 &&
        !collapsedRef.current
      ) {
        collapsedRef.current = true;
        setCollapsedPathname(pathname);
      } else if (
        nextDirection === "up" &&
        distance >= 20 &&
        collapsedRef.current
      ) {
        collapsedRef.current = false;
        setCollapsedPathname(null);
      }

      lastYRef.current = currentY;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const handleExpand = () => {
    const currentY = Math.max(0, window.scrollY);
    lastYRef.current = currentY;
    anchorYRef.current = currentY;
    directionRef.current = null;
    collapsedRef.current = false;
    setCollapsedPathname(null);
  };

  if (!activeItem) {
    return null;
  }

  const ActiveIcon = activeItem.icon;

  return (
    <LayoutGroup id="mobile-nav">
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 md:hidden"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <motion.nav
          layout
          aria-label="Navigasi bawah"
          transition={{ layout: PILL_SPRING }}
          style={{ borderRadius: 9999 }}
          className={cn(
            "neu-pill pointer-events-auto overflow-hidden rounded-full",
            isCollapsed ? "w-auto" : "w-full max-w-[400px]"
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {isCollapsed ? (
              <motion.button
                key="collapsed-pill"
                type="button"
                layout="position"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.16, ease: SOFT_EASE }}
                onClick={handleExpand}
                aria-expanded={false}
                aria-label={`Buka menu navigasi, halaman aktif: ${activeItem.label}`}
                className="flex min-h-12 items-center justify-center gap-2.5 rounded-full px-5 py-2.5 text-[14px] font-bold text-[var(--text)]"
              >
                <ActiveIcon
                  className="h-5 w-5 shrink-0 text-[var(--text)]"
                  aria-hidden={true}
                />
                <span className="whitespace-nowrap">
                  {activeItem.shortLabel}
                </span>
              </motion.button>
            ) : (
              <motion.div
                key="expanded-pill"
                layout="position"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.16, ease: SOFT_EASE }}
                className="grid grid-cols-5 items-center gap-0.5 px-2 py-1.5"
              >
                {mobileItems.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[11px] font-semibold leading-tight transition-colors",
                        active
                          ? "text-[var(--text)]"
                          : "text-[var(--text-muted)]"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="mobile-nav-active"
                          aria-hidden="true"
                          transition={PILL_SPRING}
                          style={{ borderRadius: 9999 }}
                          className="neu-inset pointer-events-none absolute inset-0 rounded-full"
                        />
                      )}
                      <Icon
                        className="relative z-10 h-5 w-5 shrink-0"
                        aria-hidden={true}
                      />
                      <span className="relative z-10 max-w-full truncate">
                        {item.shortLabel}
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "relative z-10 h-[3px] w-4 rounded-full bg-[var(--text)] transition-opacity",
                          active ? "opacity-100" : "opacity-0"
                        )}
                      />
                    </Link>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.nav>
      </div>
    </LayoutGroup>
  );
}
