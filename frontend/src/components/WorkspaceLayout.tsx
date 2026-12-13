"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar, { MobileHeader, MobileTabBar } from "@/components/Sidebar";
import { EditorialBackdrop, type BackdropVariant } from "@/components/EditorialArt";
import { ScrollProgressBar } from "@/components/ScrollReveal";
import { useAuth } from "@/components/AuthProvider";
import { ListSkeleton } from "@/components/Skeleton";

function getBackdropVariant(pathname: string | null): BackdropVariant {
  if (!pathname) return "dashboard";
  if (pathname.startsWith("/jobs")) return "jobs";
  if (pathname.startsWith("/applications")) return "applications";
  if (pathname.startsWith("/interviews")) return "interviews";
  if (pathname.startsWith("/resumes") || pathname.startsWith("/skills")) return "materials";
  return "dashboard";
}

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const backdropVariant = getBackdropVariant(pathname);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, router, user]);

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
      <ScrollProgressBar />
      <EditorialBackdrop variant={backdropVariant} />
      <a href="#workspace-content" className="app-skip-link">
        Skip to main content
      </a>
      <Sidebar />
      <MobileHeader />

      <main
        id="workspace-content"
        tabIndex={-1}
        className="relative z-10 min-h-screen pb-24 outline-none md:pb-8"
      >
        <div key={pathname} className="app-route-stage">
          {children}
        </div>
      </main>

      <MobileTabBar />
    </div>
  );
}
