"use client";

import { useEffect, useState } from "react";

/** How long a saved row flashes; app-item-saved in globals.css. */
const SAVED_MS = 1000;

/** The item that was just saved, so its row can flash once. */
export default function useSavedId() {
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (savedId === null) return;
    const timer = window.setTimeout(() => setSavedId(null), SAVED_MS);
    return () => window.clearTimeout(timer);
  }, [savedId]);

  return [savedId, setSavedId] as const;
}
