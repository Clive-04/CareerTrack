"use client";

import { useEffect } from "react";
import { startDemo } from "@/lib/demo";

/** Starts the demo in this tab, then opens it with a full load so every part reads the sample data. */
export default function DemoPage() {
  useEffect(() => {
    startDemo();
    window.location.replace("/dashboard");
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
