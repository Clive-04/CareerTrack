"use client";

import { useEffect, useState } from "react";

/** Longer than app-item-new in globals.css. */
const ENTRANCE_MS = 1000;

/**
 * Returns the ids that appeared after the list first finished loading, so a
 * newly created item can settle into place once without animating the
 * initial render.
 */
export default function useNewIds(ids: string[], isLoading: boolean) {
  const [baseline, setBaseline] = useState<Set<string> | null>(null);

  const newIds = baseline ? ids.filter((id) => !baseline.has(id)) : [];
  const newKey = newIds.join();

  // An item is new once: otherwise it would settle in again after an edit.
  useEffect(() => {
    if (!newKey) return;
    const timer = window.setTimeout(() => setBaseline((known) => new Set([...(known ?? []), ...newKey.split(",")])), ENTRANCE_MS);
    return () => window.clearTimeout(timer);
  }, [newKey]);

  // Capture the first loaded set during render (React's "adjust state while
  // rendering" pattern) so no extra effect pass or flash occurs.
  if (!isLoading && baseline === null) {
    setBaseline(new Set(ids));
    return new Set<string>();
  }

  return new Set(newIds);
}
