"use client";

import { useEffect, useRef, useState } from "react";
import { focusPage } from "@/lib/focusPage";

/**
 * Tracks which rows are saving a new status. A status menu is disabled while it
 * saves, and its row may then move to another list. Both drop focus, so this
 * gives it back once every save has ended.
 */
export default function useStatusSave() {
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const changedSelect = useRef<HTMLSelectElement | null>(null);
  const isSaving = savingIds.length > 0;

  useEffect(() => {
    if (!isSaving) return;
    // Runs when the last save ends.
    return () => {
      const select = changedSelect.current;
      changedSelect.current = null;
      if (!select || document.activeElement !== document.body) return;
      if (select.isConnected) select.focus({ preventScroll: true });
      else focusPage();
    };
  }, [isSaving]);

  async function saveStatus(id: string, select: HTMLSelectElement, save: () => Promise<void>) {
    changedSelect.current = select;
    setSavingIds((ids) => [...ids, id]);
    try {
      await save();
    } finally {
      setSavingIds((ids) => ids.filter((savingId) => savingId !== id));
    }
  }

  return { savingIds, saveStatus };
}
