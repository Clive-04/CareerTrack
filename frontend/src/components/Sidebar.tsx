"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  FileText,
  FolderKanban,
  Gauge,
  LogOut,
  UserPlus,
  Shapes,
  type LucideIcon,
} from "lucide-react";
import ActionMenu from "@/components/ActionMenu";
import { useAuth } from "@/components/AuthProvider";
import { exitDemo, isDemo } from "@/lib/demo";

type NavItem = { label: string; mobileLabel?: string; href: string; icon: LucideIcon };

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Pipeline",
    items: [
      { label: "Overview", href: "/dashboard", icon: Gauge },
      { label: "Jobs", href: "/jobs", icon: BriefcaseBusiness },
      { label: "Applications", mobileLabel: "Apps", href: "/applications", icon: ClipboardList },
      { label: "Interviews", href: "/interviews", icon: CalendarDays },
    ],
  },
  {
    label: "Materials",
    items: [
      { label: "Resumes", href: "/resumes", icon: FileText },
      { label: "Skills", href: "/skills", icon: Shapes },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = [...NAV_GROUPS[0].items, ...NAV_GROUPS[1].items];
const PRIMARY_TABS = NAV_GROUPS[0].items;
const MATERIALS_PATHS = ["/resumes", "/skills"];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

function Initials() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#15382c] text-xs font-bold text-[#f7f4ec]"
    >
      {`${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase()}
    </span>
  );
}

function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { user, logout } = useAuth();
  if (!user) return null;
  const fullName = `${user.first_name} ${user.last_name}`;

  return (
    <ActionMenu
      label={`Account: ${fullName}`}
      buttonClassName="flex min-h-10 items-center gap-2 rounded-full border border-[#cfc8b8] bg-white pl-1.5 pr-3 text-xs font-semibold text-[#171614] transition-colors hover:border-[#171614] hover:bg-[#f8f6f0]"
      menuClassName="right-0 top-full mt-2 w-56"
      buttonContent={
        <>
          <Initials />
          {!compact && <span className="max-w-[7.5rem] truncate">{user.first_name}</span>}
          <ChevronDown size={14} className="shrink-0 text-[#5e5a52]" aria-hidden="true" />
        </>
      }
      header={
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#171614]">{fullName}</p>
          <p className="truncate text-xs text-[#5e5a52]">{user.email}</p>
        </div>
      }
      items={isDemo()
        ? [{ label: "Create account", icon: UserPlus, onSelect: () => exitDemo("/register") }, { label: "Exit demo", icon: LogOut, onSelect: () => exitDemo("/") }]
        : [{ label: "Log out", icon: LogOut, tone: "danger", onSelect: logout }]}
    />
  );
}

/**
 * Editorial Top Pill Navigation (md+) — replaces the heavy left sidebar for an
 * airy, magazine-grade workspace where every section is 1 click away.
 */
export default function Sidebar() {
  const pathname = usePathname();
  const isActive = useIsActive();
  const { user } = useAuth();
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const syncPill = () => {
      const activeEl = navRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!activeEl) {
        setPill(null);
        return;
      }
      setPill({ left: activeEl.offsetLeft, width: activeEl.offsetWidth });
    };
    syncPill();
    window.addEventListener("resize", syncPill);
    return () => window.removeEventListener("resize", syncPill);
  }, [pathname]);

  if (!user) return null;

  return (
    <header className="app-topbar sticky top-0 z-40 hidden border-b border-[#dfd9ca] bg-[#f3f0e8]/95 backdrop-blur-md md:block">
      <div className="mx-auto flex h-[4.5rem] max-w-[78rem] items-center justify-between gap-4 px-8 lg:px-9">
        <Link
          href="/dashboard"
          className="group flex items-center gap-2.5"
          aria-label="CareerTrack overview"
        >
          <span className="font-display flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#15382c] text-lg font-bold text-[#f7f4ec] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
            C
          </span>
          <span className="font-display text-[1.25rem] font-bold tracking-tight text-[#171614] max-lg:hidden">
            CareerTrack
          </span>
        </Link>

        <nav
          ref={navRef}
          aria-label="Workspace"
          className="relative flex items-center gap-0.5 rounded-full border border-[#dfd9ca] bg-[#ebe6da] p-1"
        >
          {pill && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 top-1 left-0 rounded-full bg-white shadow-[0_2px_8px_rgba(23,22,20,0.08)] transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateX(${pill.left}px)`, width: `${pill.width}px` }}
            />
          )}
          {ALL_NAV_ITEMS.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className="app-nav-link relative z-10 !bg-transparent !shadow-none"
            >
              {label}
            </Link>
          ))}
        </nav>

        <AccountMenu />
      </div>
    </header>
  );
}

/** Phone header (below md): Editorial linen header with brand and bordered account pill. */
export function MobileHeader() {
  return (
    <header className="app-phonebar sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#dfd9ca] bg-[#f3f0e8]/95 px-4 backdrop-blur-md md:hidden">
      <Link href="/dashboard" className="flex items-center gap-2" aria-label="CareerTrack overview">
        <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-[#15382c] text-base font-bold text-[#f7f4ec]">
          C
        </span>
        <span className="font-display text-lg font-bold text-[#171614]">CareerTrack</span>
      </Link>
      <AccountMenu compact />
    </header>
  );
}

/** Phone 5-tab bottom bar (below md). Materials opens /resumes with direct [Resumes | Skills] switcher. */
export function MobileTabBar() {
  const isActive = useIsActive();
  const materialsActive = MATERIALS_PATHS.some((path) => isActive(path));

  return (
    <nav
      aria-label="Workspace"
      className="app-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-[#dfd9ca] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="flex">
        {PRIMARY_TABS.map(({ label, mobileLabel, href, icon: Icon }) => (
          <li key={href} className="flex flex-1">
            <Link
              href={href}
              aria-label={label}
              aria-current={isActive(href) ? "page" : undefined}
              className="app-tabbar-link"
            >
              <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
              <span>{mobileLabel ?? label}</span>
            </Link>
          </li>
        ))}
        <li className="flex flex-1">
          <Link
            href="/resumes"
            aria-label="Materials"
            aria-current={materialsActive ? "page" : undefined}
            className="app-tabbar-link"
          >
            <FolderKanban size={19} strokeWidth={1.9} aria-hidden="true" />
            <span>Materials</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
