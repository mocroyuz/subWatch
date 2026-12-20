import { useCallback, useEffect, useRef, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";

interface CorbelAddSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  /** The button that opened the modal: it gets focus back on close. */
  triggerRef: RefObject<HTMLElement | null>;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * The "Add subscription" modal opened by the + button above the dashboard dock.
 * For now it is an empty white card; the form goes inside once its design is settled.
 * Escape and a click on the backdrop close it.
 */
export function CorbelAddSubscriptionModal({ open, onClose, triggerRef }: CorbelAddSubscriptionModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    onClose();
    triggerRef.current?.focus();
  }, [onClose, triggerRef]);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "Tab") {
        /* nothing focusable inside yet: keep focus on the dialog instead of the page behind it */
        e.preventDefault();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] grid place-items-center p-4">
          <motion.button
            type="button"
            tabIndex={-1}
            aria-label="Close"
            onClick={close}
            className="absolute inset-0 cursor-default bg-[rgba(14,24,32,.28)] backdrop-blur-[6px] [.cb[data-theme=dark]_&]:bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Add subscription"
            tabIndex={-1}
            className="relative min-h-[320px] w-full max-w-[480px] rounded-[24px] bg-white shadow-[var(--cb-shadow-pop)] outline-none"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.16 } }}
            transition={{ duration: 0.35, ease: EASE }}
          />
        </div>
      )}
    </AnimatePresence>
  );
}
