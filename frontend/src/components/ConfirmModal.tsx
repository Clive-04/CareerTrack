"use client";

import { useRef, useState, type ReactNode } from "react";
import Modal from "@/components/Modal";

/** Asks before something that can't be undone. A second press while it runs does nothing. */
export default function ConfirmModal({
  open,
  title,
  description,
  error,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  error?: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  async function confirm() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try { await onConfirm(); }
    finally { running.current = false; setBusy(false); }
  }

  return (
    <Modal open={open} onClose={onCancel} busy={busy} alert title={title} description={description} className="!w-[min(28rem,calc(100vw-2rem))] max-md:!w-full">
      {error && <p role="alert" className="app-notice-error mx-5 mt-4 md:mx-6">{error}</p>}
      <div className="app-modal-footer mt-5">
        <button type="button" data-autofocus onClick={onCancel} disabled={busy} className="app-button-secondary">Cancel</button>
        {/* Not disabled while busy: that would drop the keyboard focus, and confirm() already ignores a second press. */}
        <button type="button" onClick={confirm} aria-disabled={busy} aria-busy={busy} className="app-button-danger">
          {busy && <span className="app-spinner" aria-hidden="true" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
