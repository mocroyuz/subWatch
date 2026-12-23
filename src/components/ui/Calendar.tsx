import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type CalendarProps = {
  value: string;
  onChange: (value: string) => void;
  minDate?: string;
  maxDate?: string;
  language?: "en" | "fr";
};

const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const fromIsoDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const monthKey = (date: Date) => date.getFullYear() * 12 + date.getMonth();

export function Calendar({
  value,
  onChange,
  minDate = "2000-01-01",
  maxDate = "9999-12-31",
  language = "en",
}: CalendarProps) {
  const locale = language === "fr" ? "fr-FR" : "en-GB";
  const text = (english: string, french: string) => language === "fr" ? french : english;
  const [visibleMonth, setVisibleMonth] = useState(() =>
    value ? monthStart(fromIsoDate(value)) : monthStart(new Date()),
  );

  const days = useMemo(() => {
    const first = monthStart(visibleMonth);
    const mondayOffset = (first.getDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(first.getFullYear(), first.getMonth(), 1 - mondayOffset + index);
      const iso = toIsoDate(date);
      return {
        date,
        iso,
        outside: date.getMonth() !== visibleMonth.getMonth(),
        disabled: iso < minDate || iso > maxDate,
      };
    });
  }, [visibleMonth, minDate, maxDate]);

  const min = fromIsoDate(minDate);
  const max = fromIsoDate(maxDate);
  const canGoPrevious = monthKey(visibleMonth) > monthKey(min);
  const canGoNext = monthKey(visibleMonth) < monthKey(max);
  const today = toIsoDate(new Date());
  const monthLabel = visibleMonth.toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });

  const changeMonth = (amount: number) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  };

  return (
    <div
      className="mt-5 w-full max-w-none rounded-[16px] border border-[var(--cb-line)] bg-[var(--cb-well)]/35 p-3.5 sm:p-4"
      aria-label={text("Date picker calendar", "Calendrier de sélection de date")}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => changeMonth(-1)}
          disabled={!canGoPrevious}
          aria-label={text("Previous month", "Mois précédent")}
          className="grid size-9 place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)] disabled:pointer-events-none disabled:opacity-25"
        >
          <ChevronLeft size={17} strokeWidth={2} aria-hidden="true" />
        </button>
        <p className="text-[14px] font-semibold capitalize text-[var(--cb-text)]">{monthLabel}</p>
        <button
          type="button"
          onClick={() => changeMonth(1)}
          disabled={!canGoNext}
          aria-label={text("Next month", "Mois suivant")}
          className="grid size-9 place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)] disabled:pointer-events-none disabled:opacity-25"
        >
          <ChevronRight size={17} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className="grid w-full grid-cols-7 gap-x-1 gap-y-1 sm:gap-x-2" role="grid" aria-label={monthLabel}>
        {(language === "fr" ? ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]).map((day) => (
          <span
            key={day}
            role="columnheader"
            className="grid h-8 place-items-center text-[11px] font-semibold text-[var(--cb-faint)]"
          >
            {day}
          </span>
        ))}
        {days.map(({ date, iso, outside, disabled }) => {
          const selected = value === iso;
          const isToday = today === iso;
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              onClick={() => {
                if (disabled) return;
                onChange(iso);
                if (outside) setVisibleMonth(monthStart(date));
              }}
              disabled={disabled}
              aria-label={date.toLocaleDateString(locale, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              aria-pressed={selected}
              aria-current={isToday ? "date" : undefined}
              className={`relative mx-auto grid aspect-square w-full max-w-12 place-items-center rounded-[10px] text-[13px] font-medium tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#444444] disabled:pointer-events-none disabled:opacity-20 ${
                selected
                  ? "bg-[#222222] text-white shadow-[0_3px_8px_rgba(0,0,0,.22)] hover:bg-[#111111]"
                  : outside
                    ? "text-[var(--cb-faint)]/45 hover:bg-[var(--cb-well)]"
                    : "text-[var(--cb-text)] hover:bg-[var(--cb-well)]"
              } ${isToday && !selected ? "ring-1 ring-inset ring-[#444444]/55" : ""}`}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default Calendar;
