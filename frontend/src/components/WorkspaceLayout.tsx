"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar, { ALL_NAV_ITEMS, MobileHeader, MobileTabBar } from "@/components/Sidebar";
import { useAuth } from "@/components/AuthProvider";
import { ListSkeleton } from "@/components/Skeleton";

const menuIndex = (pathname: string) => ALL_NAV_ITEMS.findIndex(({ href }) => pathname.startsWith(href));

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, router, user]);

  // Runs before the new page is painted, so the page transition already has the
  // new colors and slides in the direction of the menu. On <html> so dialogs get the colors too.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const from = menuIndex(previousPathname.current);
    const to = menuIndex(pathname);
    previousPathname.current = pathname;
    root.dataset.page = ALL_NAV_ITEMS[to]?.href.slice(1);
    root.style.setProperty("--dir", to < from ? "-1" : "1");
    return () => { delete root.dataset.page; };
  }, [pathname]);

  if (isLoading || !user) {
    return (
      <div className="app-shell min-h-screen">
        <div className="app-page space-y-6" aria-busy="true">
          <span className="app-skeleton block h-9 w-56" aria-hidden="true" />
          <ListSkeleton rows={4} label="Checking your session" />
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell min-h-screen">
      <a href="#workspace-content" className="app-skip-link">
        Skip to main content
      </a>
      <Sidebar />
      <MobileHeader />

      <main
        id="workspace-content"
        tabIndex={-1}
        className="relative z-10 min-h-screen scroll-mt-20 pb-24 outline-none md:pb-8"
      >
        {children}
      </main>

      <MobileTabBar />
    </div>
  );
}
