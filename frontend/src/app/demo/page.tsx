"use client";

import { useEffect } from "react";
import { startDemo } from "@/lib/demo";

// Only these pages, so a link can never send someone to another site.
const PAGES = ["dashboard", "jobs", "applications", "interviews", "resumes", "skills"];

/** Starts the demo in this tab, then opens it with a full load so every part reads the sample data. */
export default function DemoPage() {
  useEffect(() => {
    startDemo();
    const to = new URLSearchParams(window.location.search).get("to") ?? "";
    window.location.replace(`/${PAGES.includes(to) ? to : "dashboard"}`);
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div role="status" className="app-loading-state">
        <span className="app-spinner" aria-hidden="true" />
        Opening the demo…
      </div>
    </main>
  );
}
