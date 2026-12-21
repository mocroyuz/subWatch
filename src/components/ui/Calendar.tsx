import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type CalendarProps = {
  value: string;
  onChange: (value: string) => void;
  minDate?: string;
  maxDate?: string;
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
  maxDate = toIsoDate(new Date()),
}: CalendarProps) {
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
  const monthLabel = visibleMonth.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

  const changeMonth = (amount: number) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  };

  return (
    <div
      className="mx-auto mt-5 w-full max-w-[336px] rounded-[16px] border border-[var(--cb-line)] bg-[var(--cb-well)]/35 p-3.5"
      aria-label="Calendrier de sélection de date"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => changeMonth(-1)}
          disabled={!canGoPrevious}
          aria-label="Mois précédent"
          className="grid size-9 place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)] disabled:pointer-events-none disabled:opacity-25"
        >
          <ChevronLeft size={17} strokeWidth={2} aria-hidden="true" />
        </button>
        <p className="text-[14px] font-semibold capitalize text-[var(--cb-text)]">{monthLabel}</p>
        <button
          type="button"
          onClick={() => changeMonth(1)}
          disabled={!canGoNext}
          aria-label="Mois suivant"
          className="grid size-9 place-items-center rounded-full text-[var(--cb-muted)] transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)] disabled:pointer-events-none disabled:opacity-25"
        >
          <ChevronRight size={17} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1" role="grid" aria-label={monthLabel}>
        {["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."].map((day) => (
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
              aria-label={date.toLocaleDateString("fr-FR", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              aria-pressed={selected}
              aria-current={isToday ? "date" : undefined}
              className={`relative mx-auto grid size-9 place-items-center rounded-[10px] text-[13px] font-medium tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a7a58] disabled:pointer-events-none disabled:opacity-20 ${
                selected
                  ? "bg-[#0f4a36] text-white shadow-[0_3px_8px_rgba(15,74,54,.22)] hover:bg-[#0b3a2a]"
                  : outside
                    ? "text-[var(--cb-faint)]/45 hover:bg-[var(--cb-well)]"
                    : "text-[var(--cb-text)] hover:bg-[var(--cb-well)]"
              } ${isToday && !selected ? "ring-1 ring-inset ring-[#1a7a58]/55" : ""}`}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--cb-line)] pt-3">
        <span className="text-[11px] text-[var(--cb-faint)]">Sélectionne le dernier paiement</span>
        <button
          type="button"
          onClick={() => {
            onChange(today);
            setVisibleMonth(monthStart(new Date()));
          }}
          disabled={today < minDate || today > maxDate}
          className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#1a7a58] transition-colors hover:bg-[#1a7a58]/10 disabled:opacity-40"
        >
          Aujourd’hui
        </button>
      </div>
    </div>
  );
}

export default Calendar;
