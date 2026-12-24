import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays } from "lucide-react";
import { Calendar } from "../ui/Calendar";
import { parseISO } from "../../lib/schedule";

/** A date shown as a button that opens the app's calendar next to it. */
export function DatePopover({ value, onChange, label, placeholder, minDate = "2000-01-01", maxDate = "9999-12-31", language = "en" }: {
  value: string;
  onChange: (date: string) => void;
  /** Read by screen readers. */
  label: string;
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
  language?: "en" | "fr";
}) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number; maxHeight: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const popupId = useId();
  const shown = value
    ? parseISO(value).toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric" })
    : placeholder ?? (language === "fr" ? "Choisir une date" : "Choose date");

  useLayoutEffect(() => {
    if (!calendarOpen) return;

    const updatePosition = () => {
      const anchor = buttonRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const width = Math.min(380, window.innerWidth - 24);
      const estimatedHeight = 420;
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const maxHeight = Math.max(220, window.innerHeight - 24);
      let top: number;

      if (spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove) {
        top = Math.min(rect.bottom + 8, window.innerHeight - Math.min(estimatedHeight, maxHeight) - 12);
      } else {
        top = Math.max(12, rect.top - Math.min(estimatedHeight, maxHeight) - 8);
      }

      const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
      setPosition({ top, left, maxHeight });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    document.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("scroll", updatePosition, true);
    };
  }, [calendarOpen]);

  useLayoutEffect(() => {
    if (!calendarOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || popupRef.current?.contains(target)) return;
      setCalendarOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCalendarOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [calendarOpen]);

  const portalTarget = typeof document !== "undefined"
    ? document.querySelector(".subscription-management") ?? document.querySelector(".cb") ?? document.body
    : null;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${label}${value ? ` : ${shown}` : ""}`}
        aria-expanded={calendarOpen}
        aria-controls={popupId}
        aria-haspopup="dialog"
        onClick={() => setCalendarOpen((open) => !open)}
        className="cb-btn inline-flex !h-9 !w-[168px] items-center justify-between gap-2 !rounded-xl !px-3 text-left !text-[11.5px] max-lg:!h-11 max-lg:!text-[13px]"
      >
        <span className="truncate">{shown}</span>
        <CalendarDays size={14} className="shrink-0 cb-faint" aria-hidden="true" />
      </button>
      {calendarOpen && position && portalTarget && createPortal(
        <div
          ref={popupRef}
          id={popupId}
          role="dialog"
          aria-label={label}
          className="cb-float fixed z-[9999] text-[var(--cb-text)] w-[min(380px,calc(100vw-24px))] overflow-y-auto rounded-[18px] p-2"
          style={{
            top: position.top,
            left: position.left,
            maxHeight: position.maxHeight,
          }}
        >
          <Calendar
            value={value}
            onChange={(date) => {
              onChange(date);
              setCalendarOpen(false);
            }}
            minDate={minDate}
            maxDate={maxDate}
            language={language}
          />
        </div>,
        portalTarget,
      )}
    </div>
  );
}
