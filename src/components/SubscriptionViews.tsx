import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, CalendarDays, CheckCircle2, Clock3, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { SubscriptionLogo } from "./dashboard/subscriptionLogos";
import { Calendar } from "./ui/Calendar";
import type { TrackedSubscription } from "../types";

interface ViewProps {
  subscriptions: TrackedSubscription[];
  loading: boolean;
  onAdd: () => void;
  onSetRenewal: (id: string, date: string | null) => void;
}

/* ── Dates & money ──────────────────────────────────────────────────────── */
const CYCLE_LABEL: Record<TrackedSubscription["frequency"], string> = {
  weekly: "Weekly", monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly", one_time: "One-time",
};
const PER_MONTH: Record<TrackedSubscription["frequency"], number> = {
  weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, one_time: 0,
};
const STEP_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 } as const;

const money = (n: number, currency: string) => new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(n);
const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseISO = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};
const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};
const isBilled = (s: TrackedSubscription) => s.status === "active" || s.status === "trial";

/** Charge dates from `anchor`, one per billing cycle, up to `to`. */
function series(anchorISO: string, frequency: TrackedSubscription["frequency"], to: Date): Date[] {
  const anchor = parseISO(anchorISO);
  const out: Date[] = [];
  for (let k = 0; k < 2000; k++) {
    let date: Date;
    if (frequency === "one_time") date = anchor;
    else if (frequency === "weekly") date = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + 7 * k);
    else {
      // Keep the anchor day, clamped to short months (31 Jan → 28 Feb → 31 Mar).
      const month = anchor.getMonth() + STEP_MONTHS[frequency] * k;
      const last = new Date(anchor.getFullYear(), month + 1, 0).getDate();
      date = new Date(anchor.getFullYear(), month, Math.min(anchor.getDate(), last));
    }
    if (date > to) break;
    out.push(date);
    if (frequency === "one_time") break;
  }
  return out;
}

/**
 * Charges between `from` and `to`. History starts at the last payment the user reported;
 * nothing earlier is invented. A next date set by hand takes over the schedule from that day.
 */
function chargesBetween(sub: TrackedSubscription, from: Date, to: Date): Date[] {
  const { lastPaymentDate: last, nextRenewal: next, frequency } = sub;
  let dates: Date[] = [];
  if (next) {
    const today = startOfToday();
    const limit = parseISO(next) < today ? parseISO(next) : today;
    const before = last ? series(last, frequency, limit).filter((d) => d < limit) : [];
    dates = [...before, ...series(next, frequency, to)];
  } else if (last) dates = series(last, frequency, to);
  return dates.filter((d) => d >= from && d <= to);
}

/** A charge is paid once its day has gone by, or when it is the payment the user reported. */
const isPaid = (sub: TrackedSubscription, date: string) => date < iso(startOfToday()) || date === sub.lastPaymentDate;

function nextCharge(sub: TrackedSubscription): Date | null {
  const today = startOfToday();
  const end = new Date(today.getFullYear() + 2, today.getMonth(), today.getDate());
  return chargesBetween(sub, today, end).find((d) => !isPaid(sub, iso(d))) ?? null;
}

/** Sums per currency: different currencies are never added together. */
function totals(items: { amount: number; currency: string }[]) {
  const sums = new Map<string, number>();
  for (const item of items) sums.set(item.currency, (sums.get(item.currency) ?? 0) + item.amount);
  return sums.size ? [...sums].map(([currency, amount]) => money(amount, currency)).join(" + ") : money(0, "EUR");
}

/* ── Shared pieces ──────────────────────────────────────────────────────── */
function Heading({ title, onAdd }: { title: string; onAdd: () => void }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3">
      <h1 className="text-[28px] font-semibold leading-none tracking-[-0.025em]">{title}</h1>
      <button type="button" className="subscription-btn subscription-btn-ink" onClick={onAdd}>
        <Plus size={16} aria-hidden="true" /> Add
      </button>
    </div>
  );
}

function Figure({ label, value, meta }: { label: string; value: ReactNode; meta: string }) {
  return (
    <div className="subscription-pane grid min-w-0 content-start gap-1.5 px-5 py-[18px] max-sm:p-4">
      <p className="subscription-muted text-[12.5px] font-semibold">{label}</p>
      <p className="truncate text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] max-sm:text-[20px]">{value}</p>
      <p className="subscription-faint truncate text-[12.5px]">{meta}</p>
    </div>
  );
}

function RenewalInput({ sub, onSetRenewal }: { sub: TrackedSubscription; onSetRenewal: ViewProps["onSetRenewal"] }) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number; maxHeight: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const next = nextCharge(sub);
  const shown = next ? iso(next) : sub.nextRenewal ?? "";
  const label = shown
    ? parseISO(shown).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "Choose date";
  const popupId = `renewal-calendar-${sub.id}`;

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
    ? document.querySelector(".subscription-management") ?? document.body
    : null;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Choose next renewal date for ${sub.name}`}
        aria-expanded={calendarOpen}
        aria-controls={popupId}
        aria-haspopup="dialog"
        onClick={() => setCalendarOpen((open) => !open)}
        className="subscription-input inline-flex !h-9 !w-[168px] items-center justify-between gap-2 !rounded-[12px] !px-3 text-left text-[12.5px]"
      >
        <span className="truncate">{label}</span>
        <CalendarDays size={14} className="shrink-0 subscription-faint" aria-hidden="true" />
      </button>
      {calendarOpen && position && portalTarget && createPortal(
        <div
          ref={popupRef}
          id={popupId}
          role="dialog"
          aria-label={`Next renewal date for ${sub.name}`}
          className="subscription-float fixed z-[9999] w-[min(380px,calc(100vw-24px))] overflow-y-auto rounded-[18px] p-2"
          style={{
            top: position.top,
            left: position.left,
            maxHeight: position.maxHeight,
          }}
        >
          <Calendar
            value={shown}
            onChange={(date) => {
              onSetRenewal(sub.id, date);
              setCalendarOpen(false);
            }}
            minDate="2000-01-01"
            maxDate="9999-12-31"
          />
        </div>,
        portalTarget,
      )}
    </div>
  );
}

/* ── Subscriptions ──────────────────────────────────────────────────────── */
type Filter = "all" | "active" | "paused" | "cancelled";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" }, { id: "active", label: "Active" }, { id: "paused", label: "Paused" }, { id: "cancelled", label: "Cancelled" },
];

export function SubscriptionsView({ subscriptions, loading, onAdd, onSetRenewal, onEdit, onDelete }: ViewProps & {
  onEdit: (sub: TrackedSubscription) => void;
  onDelete: (sub: TrackedSubscription) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const billed = subscriptions.filter(isBilled);
  const perMonth = billed.map((s) => ({ amount: s.amount * PER_MONTH[s.frequency], currency: s.currency }));
  const upcoming = billed
    .flatMap((sub) => { const date = nextCharge(sub); return date ? [{ sub, date }] : []; })
    .sort((a, b) => a.date.getTime() - b.date.getTime())[0];

  const shown = subscriptions.filter((s) =>
    (filter === "all" || (filter === "active" ? isBilled(s) : s.status === filter)) &&
    s.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="flex flex-col gap-4">
      <Heading title="Subscriptions" onAdd={onAdd} />

      <div className="grid grid-cols-2 gap-4 max-sm:gap-2.5 lg:grid-cols-3">
        <Figure label="Per month" value={totals(perMonth)} meta={`${billed.length} active`} />
        <Figure label="Per year" value={totals(perMonth.map((p) => ({ ...p, amount: p.amount * 12 })))} meta="At current prices" />
        <div className="max-lg:col-span-2">
          <Figure label="Next charge" value={upcoming ? shortDate(upcoming.date) : "—"} meta={upcoming ? `${upcoming.sub.name} · ${money(upcoming.sub.amount, upcoming.sub.currency)}` : "No payment date yet"} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="subscription-well inline-flex rounded-full p-[3px] max-sm:w-full" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
              className={`h-8 rounded-full px-3.5 text-[12.5px] font-semibold max-sm:flex-1 ${filter === f.id ? "bg-[var(--subscription-glass-3)] shadow-[0_2px_8px_rgba(20,40,56,.1)]" : "subscription-muted"}`}>
              {f.label}
            </button>
          ))}
        </div>
        <label className="relative block w-[260px] max-sm:w-full">
          <Search size={15} className="subscription-faint pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search subscriptions" className="subscription-input !pl-10" />
        </label>
      </div>

      <div className="subscription-pane overflow-hidden">
        {shown.length === 0 ? (
          <p className="subscription-muted px-5 py-14 text-center text-[13px]">
            {loading ? "Loading…" : subscriptions.length === 0 ? "No subscriptions yet." : "Nothing matches."}
          </p>
        ) : (
          <ul className="m-0 list-none divide-y divide-[var(--subscription-line)] p-0">
            {shown.map((sub) => (
              <li key={sub.id} className="subscription-row flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5 max-sm:gap-x-3 max-sm:px-4">
                <SubscriptionLogo name={sub.name} className="h-10 w-10 shrink-0 rounded-[12px]" />
                <div className="min-w-0 flex-1 basis-[140px] max-sm:basis-0">
                  <p className="truncate text-[14px] font-semibold">{sub.name}</p>
                  <p className="subscription-faint truncate text-[12px]">
                    {[CYCLE_LABEL[sub.frequency], sub.status === "active" ? "" : sub.status[0]!.toUpperCase() + sub.status.slice(1), sub.note].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <p className="w-[100px] text-right text-[14px] font-semibold max-sm:w-auto">{money(sub.amount, sub.currency)}</p>
                <div className="flex items-center gap-2 max-sm:order-last max-sm:w-full max-sm:justify-between">
                  <span className="subscription-faint text-[12px] sm:sr-only">Renews on</span>
                  <RenewalInput sub={sub} onSetRenewal={onSetRenewal} />
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => onEdit(sub)} aria-label={`Edit ${sub.name}`} className="subscription-muted grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--subscription-well)]"><Pencil size={15} aria-hidden="true" /></button>
                  <button type="button" onClick={() => onDelete(sub)} aria-label={`Delete ${sub.name}`} className="subscription-muted grid h-9 w-9 place-items-center rounded-full hover:bg-red-500/10 hover:text-red-600"><Trash2 size={15} aria-hidden="true" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ── Calendar ───────────────────────────────────────────────────────────── */
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type CalendarCharge = {
  sub: TrackedSubscription;
  date: string;
  paid: boolean;
};

export function CalendarView({ subscriptions, loading, onAdd, onSetRenewal }: ViewProps) {
  const [month, setMonth] = useState(() => new Date(startOfToday().getFullYear(), startOfToday().getMonth(), 1));
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarCharge | null>(null);
  const todayISO = iso(startOfToday());

  const days = useMemo(() => {
    const offset = (month.getDay() + 6) % 7;
    const total = Math.ceil((offset + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7) * 7;
    return Array.from({ length: total }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - offset + i));
  }, [month]);

  const charges = useMemo<CalendarCharge[]>(() => {
    const end = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    return subscriptions.filter(isBilled)
      .flatMap((sub) => chargesBetween(sub, month, end).map((date) => ({ sub, date: iso(date), paid: isPaid(sub, iso(date)) })))
      .sort((a, b) => a.date.localeCompare(b.date) || a.sub.name.localeCompare(b.sub.name));
  }, [subscriptions, month]);

  const eventsByDay = useMemo(() => {
    const result = new Map<string, CalendarCharge[]>();
    for (const charge of charges) {
      const current = result.get(charge.date) ?? [];
      current.push(charge);
      result.set(charge.date, current);
    }
    return result;
  }, [charges]);

  const undated = subscriptions.filter((s) => isBilled(s) && !s.nextRenewal && !s.lastPaymentDate);
  const selectedCharges = selected ? (eventsByDay.get(selected) ?? []) : [];
  const visibleCharges = selected ? selectedCharges : charges.filter((charge) => !charge.paid);
  const monthPaid = charges.filter((charge) => charge.paid);
  const monthDue = charges.filter((charge) => !charge.paid);
  const upcomingTotal = totals(monthDue.map((charge) => charge.sub));
  const paidTotal = totals(monthPaid.map((charge) => charge.sub));
  const title = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const selectedTitle = selected
    ? parseISO(selected).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })
    : "Upcoming payments";
  const go = (next: Date) => {
    setMonth(next);
    setSelected(null);
    setSelectedEvent(null);
  };

  useEffect(() => {
    if (!selectedEvent) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedEvent(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedEvent]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-[var(--cb-faint)]">Your subscriptions</p>
          <h1 className="text-[30px] font-semibold leading-none tracking-[-.045em] max-sm:text-[26px]">Calendar</h1>
          <p className="mt-2 text-[13px] text-[var(--cb-muted)]">Every renewal, in one clear view.</p>
        </div>
        <button type="button" className="subscription-btn subscription-btn-ink" onClick={onAdd}>
          <Plus size={16} aria-hidden="true" /> Add subscription
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative overflow-hidden rounded-[18px] border border-[#171717] bg-[#171717] px-4 py-4 text-white shadow-[0_12px_28px_-22px_rgba(0,0,0,.7)] sm:px-5">
          <span className="absolute right-4 top-4 grid size-8 place-items-center rounded-full bg-[#f7d11e] text-[#171717]">
            <Clock3 size={15} aria-hidden="true" />
          </span>
          <p className="text-[11px] font-semibold text-white/60">Still to pay</p>
          <p className="mt-2 truncate text-[24px] font-semibold tracking-[-.04em]">{upcomingTotal}</p>
          <p className="mt-1 text-[11px] text-white/55">{monthDue.length} upcoming {monthDue.length === 1 ? "payment" : "payments"}</p>
        </div>
        <div className="rounded-[18px] border border-[var(--cb-line)] bg-[var(--cb-float)] px-4 py-4 shadow-[0_8px_24px_-22px_rgba(0,0,0,.35)] sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold text-[var(--cb-muted)]">Already paid</p>
            <CheckCircle2 size={16} className="text-[var(--cb-faint)]" aria-hidden="true" />
          </div>
          <p className="mt-2 truncate text-[24px] font-semibold tracking-[-.04em] text-[var(--cb-text)]">{paidTotal}</p>
          <p className="mt-1 text-[11px] text-[var(--cb-faint)]">{monthPaid.length} completed {monthPaid.length === 1 ? "payment" : "payments"}</p>
        </div>
        <div className="rounded-[18px] border border-[var(--cb-line)] bg-[var(--cb-float)] px-4 py-4 shadow-[0_8px_24px_-22px_rgba(0,0,0,.35)] sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold text-[var(--cb-muted)]">Needs a date</p>
            <CalendarDays size={16} className="text-[var(--cb-faint)]" aria-hidden="true" />
          </div>
          <p className="mt-2 truncate text-[24px] font-semibold tracking-[-.04em] text-[var(--cb-text)]">{undated.length}</p>
          <p className="mt-1 text-[11px] text-[var(--cb-faint)]">Active subscriptions without a schedule</p>
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.8fr)_minmax(290px,.78fr)]">
        <section
          className="min-w-0 overflow-hidden rounded-[22px] border border-[var(--cb-line)] bg-[var(--cb-float)] shadow-[0_10px_30px_-26px_rgba(0,0,0,.4)]"
          aria-label={title}
        >
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--cb-line)] px-5 py-5 max-sm:px-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--cb-faint)]">Monthly view</p>
              <h2 className="mt-1 text-[22px] font-semibold capitalize tracking-[-.035em] text-[var(--cb-text)]" aria-live="polite">{title}</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="h-9 rounded-full border border-[var(--cb-line)] px-3 text-[11px] font-semibold text-[var(--cb-muted)] transition hover:border-[#f7d11e] hover:text-[var(--cb-text)]"
                onClick={() => go(new Date(startOfToday().getFullYear(), startOfToday().getMonth(), 1))}
              >
                Today
              </button>
              <button
                type="button"
                className="grid size-9 place-items-center rounded-full border border-[var(--cb-line)] text-[var(--cb-muted)] transition hover:border-[#f7d11e] hover:bg-[#f7d11e] hover:text-[#171717]"
                aria-label="Previous month"
                onClick={() => go(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="grid size-9 place-items-center rounded-full border border-[var(--cb-line)] text-[var(--cb-muted)] transition hover:border-[#f7d11e] hover:bg-[#f7d11e] hover:text-[#171717]"
                aria-label="Next month"
                onClick={() => go(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="grid grid-cols-7 border-b border-[var(--cb-line)] bg-[var(--cb-well)]/35 px-2 py-2.5 sm:px-3">
            {WEEKDAYS.map((day) => (
              <span key={day} className="text-center text-[10px] font-bold uppercase tracking-[.1em] text-[var(--cb-faint)]">
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-px bg-[var(--cb-line)] p-px">
            {days.map((date) => {
              const key = iso(date);
              const outside = date.getMonth() !== month.getMonth();
              const isToday = key === todayISO;
              const isSelected = selected === key;
              const events = outside ? [] : eventsByDay.get(key) ?? [];
              return (
                <motion.div
                  key={key}
                  layout
                  className={"group flex min-h-[126px] min-w-0 flex-col gap-2 bg-[var(--cb-float)] p-2 transition-colors max-lg:min-h-[108px] max-md:min-h-[82px] max-sm:min-h-[72px] max-sm:p-1 " + (outside ? "opacity-35 " : "") + (isSelected ? "bg-[#f7d11e]/10" : "")}
                  style={{ zIndex: isSelected ? 1 : 0 }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      disabled={outside}
                      aria-pressed={isSelected}
                      aria-label={date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                      onClick={() => setSelected(isSelected ? null : key)}
                      className={"grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold tabular-nums transition max-sm:size-6 " + (isToday ? "bg-[#f7d11e] text-[#171717] shadow-[0_2px_8px_rgba(247,209,30,.28)]" : isSelected ? "bg-[#171717] text-white" : "text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]") + " disabled:cursor-default"}
                    >
                      {date.getDate()}
                    </button>
                    {events.length > 0 && (
                      <span className="rounded-full bg-[var(--cb-well)] px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-[var(--cb-faint)] max-sm:px-1">
                        {events.length}
                      </span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">
                    {events.slice(0, 3).map((charge) => (
                      <motion.button
                        key={charge.sub.id + "-" + charge.date}
                        type="button"
                        layout
                        onClick={() => {
                          setSelected(key);
                          setSelectedEvent(charge);
                        }}
                        aria-label={charge.sub.name + ", " + money(charge.sub.amount, charge.sub.currency) + ", " + (charge.paid ? "paid" : "upcoming")}
                        className={"flex min-w-0 items-center gap-1.5 rounded-[9px] border px-1.5 py-1 text-left transition max-sm:justify-center max-sm:border-0 max-sm:bg-transparent max-sm:px-0 " + (charge.paid ? "border-[var(--cb-line)] bg-[var(--cb-well)]/60 opacity-60" : "border-[#f7d11e]/45 bg-[#f7d11e]/15 hover:border-[#f7d11e] hover:bg-[#f7d11e]/25")}
                      >
                        <SubscriptionLogo name={charge.sub.name} className="!size-[19px] shrink-0 !rounded-[6px] max-sm:!size-[22px]" />
                        <span className="min-w-0 flex-1 truncate text-[10px] font-semibold text-[var(--cb-text)] max-sm:hidden">
                          {charge.sub.name}
                        </span>
                        <span className="shrink-0 text-[9px] font-semibold tabular-nums text-[var(--cb-muted)] max-xl:hidden">
                          {money(charge.sub.amount, charge.sub.currency)}
                        </span>
                      </motion.button>
                    ))}
                    {events.length > 3 && (
                      <button type="button" onClick={() => setSelected(key)} className="px-1 text-left text-[10px] font-semibold text-[var(--cb-muted)] hover:text-[var(--cb-text)] max-sm:text-center">
                        +{events.length - 3} more
                      </button>
                    )}
                  </div>
                  {events.length === 0 && !outside && (
                    <button
                      type="button"
                      aria-label={"Show payments for " + key}
                      onClick={() => setSelected(isSelected ? null : key)}
                      className="mt-auto min-h-3 flex-1 rounded-md opacity-0 transition group-hover:bg-[var(--cb-well)] group-hover:opacity-100 max-sm:hidden"
                    />
                  )}
                </motion.div>
              );
            })}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cb-line)] px-5 py-3.5 max-sm:px-4">
            <div className="flex flex-wrap items-center gap-4 text-[10px] font-semibold text-[var(--cb-faint)]">
              <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[#f7d11e]" />Upcoming</span>
              <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[var(--cb-faint)] opacity-50" />Paid</span>
            </div>
            <p className="text-[10px] text-[var(--cb-faint)]">Select a payment to view details</p>
          </footer>
        </section>

        <aside className="flex min-w-0 flex-col gap-4">
          <section className="overflow-hidden rounded-[22px] border border-[var(--cb-line)] bg-[var(--cb-float)] shadow-[0_10px_30px_-26px_rgba(0,0,0,.4)]">
            <header className="border-b border-[var(--cb-line)] px-5 py-4">
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--cb-faint)]">{selected ? "Selected date" : "This month"}</p>
              <h2 className="mt-1 text-[16px] font-semibold capitalize tracking-[-.025em] text-[var(--cb-text)]">{selectedTitle}</h2>
              <p className="mt-1 text-[11px] text-[var(--cb-muted)]">
                {selected ? selectedCharges.length + (selectedCharges.length === 1 ? " payment on this day" : " payments on this day") : monthDue.length + " upcoming payments in " + title}
              </p>
            </header>
            <div className="p-3 sm:p-4">
              {visibleCharges.length === 0 ? (
                <div className="grid min-h-[180px] place-items-center px-5 py-8 text-center">
                  <div>
                    <span className="mx-auto grid size-10 place-items-center rounded-full bg-[var(--cb-well)] text-[var(--cb-muted)]">
                      <CalendarDays size={17} aria-hidden="true" />
                    </span>
                    <p className="mt-3 text-[12px] font-semibold text-[var(--cb-text)]">{loading ? "Loading payments…" : selected ? "Nothing scheduled for this day" : "You're all caught up"}</p>
                    <p className="mt-1 text-[11px] text-[var(--cb-faint)]">{selected ? "Choose another day to see its payments." : "No upcoming payments this month."}</p>
                  </div>
                </div>
              ) : (
                <ul className="m-0 list-none divide-y divide-[var(--cb-line)] p-0">
                  {visibleCharges.slice(0, selected ? 20 : 7).map((charge) => (
                    <li key={charge.sub.id + "-" + charge.date}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(charge.date);
                          setSelectedEvent(charge);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-2.5 py-3 text-left transition hover:bg-[var(--cb-well)]"
                      >
                        <SubscriptionLogo name={charge.sub.name} className="!size-9 shrink-0 !rounded-[11px]" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12px] font-semibold text-[var(--cb-text)]">{charge.sub.name}</span>
                          <span className="mt-0.5 block text-[10px] text-[var(--cb-faint)]">
                            {parseISO(charge.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
                            {" · "}{charge.paid ? "Paid" : "Upcoming"}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-[12px] font-semibold tabular-nums text-[var(--cb-text)]">{money(charge.sub.amount, charge.sub.currency)}</span>
                          <span className={"mt-0.5 block text-[9px] font-semibold " + (charge.paid ? "text-[var(--cb-faint)]" : "text-[#9a7a00]")}>
                            {charge.paid ? "Completed" : "Due"}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {selected && (
                <button type="button" onClick={() => setSelected(null)} className="mt-2 w-full rounded-full border border-[var(--cb-line)] px-3 py-2 text-[10px] font-semibold text-[var(--cb-muted)] transition hover:border-[#f7d11e] hover:text-[var(--cb-text)]">
                  Clear date filter
                </button>
              )}
            </div>
          </section>

          {undated.length > 0 && (
            <section className="overflow-hidden rounded-[22px] border border-[var(--cb-line)] bg-[var(--cb-float)]">
              <header className="border-b border-[var(--cb-line)] px-5 py-4">
                <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--cb-faint)]">Needs attention</p>
                <h2 className="mt-1 text-[15px] font-semibold text-[var(--cb-text)]">Missing a renewal date</h2>
                <p className="mt-1 text-[11px] text-[var(--cb-muted)]">Add a date to place these subscriptions on your calendar.</p>
              </header>
              <ul className="m-0 list-none divide-y divide-[var(--cb-line)] px-4 py-1">
                {undated.map((sub) => (
                  <li key={sub.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <span className="min-w-0 truncate text-[11px] font-semibold text-[var(--cb-text)]">{sub.name}</span>
                    <RenewalInput sub={sub} onSetRenewal={onSetRenewal} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            className="fixed inset-0 z-[10000] grid place-items-center bg-black/55 p-4 backdrop-blur-md"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedEvent(null)}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label={selectedEvent.sub.name + " payment details"}
              initial={{ opacity: 0, y: 18, scale: .94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: .96 }}
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-[390px] overflow-hidden rounded-[24px] border border-white/10 bg-[#171717] text-white shadow-[0_30px_90px_rgba(0,0,0,.5)]"
            >
              <div className="h-1.5 bg-[#f7d11e]" />
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <SubscriptionLogo name={selectedEvent.sub.name} className="!size-12 shrink-0 !rounded-[14px]" />
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold">{selectedEvent.sub.name}</p>
                      <p className="mt-0.5 text-[11px] text-white/55">{CYCLE_LABEL[selectedEvent.sub.frequency]} subscription</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setSelectedEvent(null)} aria-label="Close payment details" className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-white/70 transition hover:bg-white/20 hover:text-white">
                    <X size={15} aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-6 rounded-[17px] bg-white/[.06] p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[.15em] text-white/45">Payment amount</p>
                  <p className="mt-1 text-[30px] font-semibold tracking-[-.045em]">{money(selectedEvent.sub.amount, selectedEvent.sub.currency)}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <span className="flex items-center gap-2 text-[11px] text-white/65">
                      <CalendarDays size={13} aria-hidden="true" />
                      {parseISO(selectedEvent.date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                    </span>
                    <span className={"rounded-full px-2.5 py-1 text-[9px] font-bold " + (selectedEvent.paid ? "bg-white/10 text-white/65" : "bg-[#f7d11e] text-[#171717]")}>
                      {selectedEvent.paid ? "PAID" : "UPCOMING"}
                    </span>
                  </div>
                </div>
                {selectedEvent.sub.note && (
                  <p className="mt-4 text-[11px] leading-5 text-white/55">{selectedEvent.sub.note}</p>
                )}
                <button type="button" onClick={() => setSelectedEvent(null)} className="mt-5 h-10 w-full rounded-full bg-[#f7d11e] text-[12px] font-bold text-[#171717] transition hover:bg-[#ffe15a]">
                  Done
                </button>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
