"use client";

import { useEffect, useState } from "react";

/** app-item-leaving in globals.css: 140 ms delay, 260 ms motion, one frame spare. */
const LEAVING_MS = 420;

/**
 * Keeps a deleted item in the list until it has slid out. Call setLeaving(item)
 * before deleting and setLeaving(null) if that fails. A timer ends it, because a
 * row that is hidden meanwhile never reports the end of its animation.
 */
export default function useLeavingItem<T extends { id: string }>(items: T[]) {
  const [leaving, setLeaving] = useState<T | null>(null);
  const isGone = leaving !== null && !items.some(({ id }) => id === leaving.id);
  const leavingId = isGone ? leaving.id : null;

  useEffect(() => {
    if (leavingId === null) return;
    const timer = window.setTimeout(() => setLeaving(null), LEAVING_MS);
    return () => window.clearTimeout(timer);
  }, [leavingId]);

  return { rows: isGone ? [...items, leaving] : items, leavingId, setLeaving };
}
