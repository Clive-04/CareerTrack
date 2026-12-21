"use client";

import { memo, useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

const FOCUSABLE = "a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex='-1'])";

/** Open modals, oldest first. Only the last one answers the keyboard. */
const openModals: HTMLDialogElement[] = [];
/** The page's own body styles, saved by the first modal and put back by the last. */
let pageStyle = { overflow: "", paddingRight: "" };

// Keeps the last open content on screen while the modal closes, after the page has cleared its state.
const HoldWhileClosing = memo(
  function HoldWhileClosing({ children }: { open: boolean; children: ReactNode }) { return children; },
  (_, next) => !next.open,
);

type ModalProps = {
  open: boolean;
  onClose: () => void;
  /** Runs after the closing motion. */
  onExited?: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** Blocks every way of closing, e.g. while saving. */
  busy?: boolean;
  /** A question that needs an answer: the description moves into the body. */
  alert?: boolean;
  closeLabel?: string;
  headerAction?: ReactNode;
  className?: string;
  children: ReactNode;
};

/**
 * Takes the page's color, opens from the pressed button and closes faster than
 * it opens. Put data-autofocus on the control that should get focus first.
 */
export default function Modal({ open, onClose, onExited, title, description, busy = false, alert = false, closeLabel = "Close", headerAction, className = "", children }: ModalProps) {
  const [present, setPresent] = useState(open);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();

  if (open && !present) setPresent(true);

  const requestClose = useEffectEvent(() => { if (!busy) onClose(); });

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const dialog = dialogRef.current;
    if (!dialog || openModals.at(-1) !== dialog) return;
    if (event.key === "Escape") {
      event.preventDefault();
      requestClose();
      return;
    }
    if (event.key !== "Tab") return;

    // Tab loops inside the modal instead of leaving for the browser's toolbar.
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
      .filter((element) => !element.hasAttribute("disabled") && element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable.at(-1);
    const active = document.activeElement;
    const outside = !dialog.contains(active);
    if (!first || !last) event.preventDefault();
    else if (event.shiftKey && (active === first || outside)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (active === last || outside)) { event.preventDefault(); first.focus(); }
  });

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    const trigger = document.activeElement;
    if (trigger instanceof HTMLElement && trigger !== document.body) {
      const box = trigger.getBoundingClientRect();
      dialog.style.setProperty("--from-x", `${(box.left + box.width / 2 - window.innerWidth / 2) * 0.35}px`);
      dialog.style.setProperty("--from-y", `${(box.top + box.height / 2 - window.innerHeight / 2) * 0.35}px`);
    }

    if (openModals.length === 0) {
      const { overflow, paddingRight } = document.body.style;
      pageStyle = { overflow, paddingRight };
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    openModals.push(dialog);
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      openModals.splice(openModals.indexOf(dialog), 1);
      if (openModals.length === 0) Object.assign(document.body.style, pageStyle);
      // close() gives focus back to the trigger. A deleted row takes its button with it.
      dialog.close();
      if (trigger && (!trigger.isConnected || trigger.closest("[inert]"))) {
        const below = openModals.at(-1)?.querySelector<HTMLElement>("[tabindex='-1']");
        (below ?? document.getElementById("workspace-content"))?.focus({ preventScroll: true });
      }
    };
  }, [open]);

  const handleExited = useEffectEvent(() => {
    setPresent(false);
    onExited?.();
  });

  useEffect(() => {
    if (open || !present) return;
    let active = true;
    const closing = dialogRef.current?.getAnimations?.() ?? [];
    Promise.allSettled(closing.map((animation) => animation.finished)).then(() => { if (active) handleExited(); });
    return () => { active = false; };
  }, [open, present]);

  if (!present) return null;

  return (
    <dialog
      ref={dialogRef}
      role={alert ? "alertdialog" : undefined}
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      inert={!open}
      className={`app-modal ${className}`}
      // A file input inside also sends "cancel", so only answer the dialog's own.
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (!busy) onClose();
      }}
      // Browsers may close a modal without asking; put it back, or tell the page.
      onClose={(event) => {
        if (event.target !== event.currentTarget || !open || event.currentTarget.open) return;
        if (busy) event.currentTarget.showModal();
        else onClose();
      }}
    >
      <HoldWhileClosing open={open}>
        <div className="app-modal-header">
          <div className="min-w-0 flex-1">
            <h2 id={`${id}-title`}>{title}</h2>
            {description && !alert && <p id={`${id}-description`} className="text-sm leading-5 text-[var(--page-soft)]">{description}</p>}
          </div>
          {headerAction}
          <button type="button" aria-label={closeLabel} title="Close" onClick={onClose} disabled={busy} className="app-icon-button">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {alert && <div id={`${id}-description`} className="app-modal-body space-y-2 !pb-0 leading-6">{description}</div>}
        {children}
      </HoldWhileClosing>
    </dialog>
  );
}
