import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, CalendarDays, Pencil, Plus, Search, Trash2, X } from "lucide-react";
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
const CALENDAR_BRAND_COLORS: Record<string, string> = {
  Netflix: "#E50914", Spotify: "#1DB954", Deezer: "#7C3AED", "YouTube Premium": "#FF0033",
  "Disney+": "#113CCF", "Amazon Prime": "#00A8E0", "iCloud+": "#5C9AE8", "Google One": "#4285F4",
  Dropbox: "#0061FF", "ChatGPT Plus": "#10A37F", "Claude Pro": "#D97757",
  "Gemini Advanced": "#4285F4", "Adobe Creative Cloud": "#EB1000", "Canva Pro": "#7D2AE8",
  "Xbox Game Pass": "#107C10", "PlayStation Plus": "#003791", Notion: "#111111",
};
const CALENDAR_FALLBACK_COLORS = ["#F7D11E", "#8B5CF6", "#EC4899", "#14B8A6", "#64748B", "#FF6D00"];
function subscriptionColor(sub: TrackedSubscription) {
  if (sub.calendarColor && /^#[0-9a-f]{6}$/i.test(sub.calendarColor)) return sub.calendarColor;
  if (CALENDAR_BRAND_COLORS[sub.name]) return CALENDAR_BRAND_COLORS[sub.name]!;
  const hash = [...sub.name.toLowerCase()].reduce((value, char) => value * 31 + char.charCodeAt(0), 7);
  return CALENDAR_FALLBACK_COLORS[Math.abs(hash) % CALENDAR_FALLBACK_COLORS.length] ?? "#F7D11E";
}
function periodStart(sub: TrackedSubscription) {
  return sub.startDate || sub.lastPaymentDate || null;
}
function periodDuration(start: string | null, end: string | null) {
  if (!start) return "Not set";
  const from = parseISO(start);
  const to = end ? parseISO(end) : startOfToday();
  const days = Math.max(1, Math.ceil((to.getTime() - from.getTime()) / 86400000) + 1);
  if (days >= 365) {
    const years = Math.floor(days / 365);
    const months = Math.floor((days % 365) / 30);
    return years + "y" + (months ? " " + months + "mo" : "");
  }
  if (days >= 30) return Math.floor(days / 30) + "mo " + (days % 30) + "d";
  return days + "d";
}
function periodDate(value: string | null) {
  return value ? parseISO(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not set";
}

type CalendarPeriodSpan = {
  sub: TrackedSubscription;
  startIndex: number;
  endIndex: number;
  lane: number;
  beginsHere: boolean;
  endsHere: boolean;
};

function makeWeekSpans(week: Date[], subscriptions: TrackedSubscription[]): {
  spans: CalendarPeriodSpan[];
  laneCount: number;
} {
  const weekStart = iso(week[0]!);
  const weekEnd = iso(week[6]!);
  const spans = subscriptions.flatMap((sub) => {
    const start = periodStart(sub);
    if (!start || start > weekEnd || (sub.endDate && sub.endDate < weekStart)) return [];
    const visibleStart = start < weekStart ? weekStart : start;
    const visibleEnd = sub.endDate && sub.endDate < weekEnd ? sub.endDate : weekEnd;
    const startIndex = week.findIndex((date) => iso(date) === visibleStart);
    const endIndex = week.findIndex((date) => iso(date) === visibleEnd);
    if (startIndex < 0 || endIndex < startIndex) return [];
    return [{
      sub,
      startIndex,
      endIndex,
      lane: 0,
      beginsHere: start >= weekStart && start <= weekEnd,
      endsHere: Boolean(sub.endDate && sub.endDate >= weekStart && sub.endDate <= weekEnd),
    }];
  }).sort((a, b) => a.startIndex - b.startIndex || a.endIndex - b.endIndex || a.sub.name.localeCompare(b.sub.name));

  const laneEnds: number[] = [];
  for (const span of spans) {
    let lane = laneEnds.findIndex((endExclusive) => endExclusive <= span.startIndex);
    if (lane < 0) lane = laneEnds.length;
    laneEnds[lane] = span.endIndex + 1;
    span.lane = lane;
  }
  return { spans, laneCount: laneEnds.length };
}

export function CalendarView({ subscriptions, loading, onAdd, onEdit }: ViewProps & {
  onEdit: (sub: TrackedSubscription) => void;
}) {
  const [month, setMonth] = useState(() => new Date(startOfToday().getFullYear(), startOfToday().getMonth(), 1));
  const [filter, setFilter] = useState("all");
  const [selectedEvent, setSelectedEvent] = useState<TrackedSubscription | null>(null);
  const todayISO = iso(startOfToday());

  const days = useMemo(() => {
    const offset = (month.getDay() + 6) % 7;
    const total = Math.ceil((offset + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7) * 7;
    return Array.from({ length: total }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - offset + i));
  }, [month]);
  const weeks = useMemo(() => Array.from({ length: days.length / 7 }, (_, index) => days.slice(index * 7, index * 7 + 7)), [days]);

  const orderedSubscriptions = useMemo(
    () => [...subscriptions].sort((a, b) => a.name.localeCompare(b.name)),
    [subscriptions],
  );
  const visibleSubscriptions = filter === "all"
    ? orderedSubscriptions
    : orderedSubscriptions.filter((sub) => sub.id === filter);
  const undated = visibleSubscriptions.filter((sub) => !periodStart(sub));
  const selectedSubscription = orderedSubscriptions.find((sub) => sub.id === filter) ?? null;
  const title = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const activePeriodCount = visibleSubscriptions.filter(periodStart).length;
  const go = (next: Date) => setMonth(next);

  const weekRows = useMemo(
    () => weeks.map((week) => ({ week, ...makeWeekSpans(week, visibleSubscriptions) })),
    [weeks, visibleSubscriptions],
  );

  useEffect(() => {
    if (!selectedEvent) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedEvent(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedEvent]);

  return (
    <div className="mx-auto flex w-full max-w-[1080px] min-w-0 flex-col gap-4 text-[var(--subscription-text,var(--cb-text,#171717))]">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-1.5 text-[9px] font-bold uppercase tracking-[.19em] text-[var(--subscription-faint,var(--cb-faint,#777))]">Your subscriptions</p>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[27px] font-semibold leading-none tracking-[-.045em] max-sm:text-[23px]">Calendar</h1>
            <span className="rounded-full bg-[var(--subscription-well,var(--cb-well,#f3f3f3))] px-2.5 py-1 text-[10px] font-semibold text-[var(--subscription-muted,var(--cb-muted,#555))]">
              {activePeriodCount} tracked
            </span>
          </div>
          <p className="mt-2 text-[12px] text-[var(--subscription-muted,var(--cb-muted,#555))]">See each subscription’s active period at a glance.</p>
        </div>
        <button type="button" className="subscription-btn subscription-btn-ink !h-9 !min-h-9 !px-3.5 !text-[12px]" onClick={onAdd}>
          <Plus size={14} aria-hidden="true" /> Add subscription
        </button>
      </header>

      <section className="overflow-hidden rounded-[16px] border border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))] bg-[var(--subscription-float,var(--cb-float,#fff))] shadow-[0_8px_28px_-24px_rgba(0,0,0,.35)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))] px-3.5 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-[var(--subscription-line-2,var(--cb-line-2,rgba(0,0,0,.16)))] p-0.5">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => go(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                className="grid size-7 place-items-center rounded-full text-[var(--subscription-muted,var(--cb-muted,#555))] transition hover:bg-[var(--subscription-well,var(--cb-well,#f3f3f3))] hover:text-[var(--subscription-text,var(--cb-text,#171717))]"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => go(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                className="grid size-7 place-items-center rounded-full text-[var(--subscription-muted,var(--cb-muted,#555))] transition hover:bg-[var(--subscription-well,var(--cb-well,#f3f3f3))] hover:text-[var(--subscription-text,var(--cb-text,#171717))]"
              >
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
            <div className="min-w-0 pl-1">
              <h2 className="truncate text-[15px] font-semibold capitalize tracking-[-.025em]" aria-live="polite">{title}</h2>
              <p className="text-[10px] text-[var(--subscription-faint,var(--cb-faint,#777))]">{visibleSubscriptions.length} {visibleSubscriptions.length === 1 ? "subscription" : "subscriptions"}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => go(new Date(startOfToday().getFullYear(), startOfToday().getMonth(), 1))}
              className="h-8 rounded-full border border-[var(--subscription-line-2,var(--cb-line-2,rgba(0,0,0,.16)))] px-3 text-[10px] font-semibold text-[var(--subscription-text,var(--cb-text,#171717))] transition hover:border-[#f7d11e] hover:bg-[#f7d11e]/15"
            >
              Today
            </button>
            <label className="flex h-8 items-center gap-2 rounded-full border border-[var(--subscription-line-2,var(--cb-line-2,rgba(0,0,0,.16)))] bg-[var(--subscription-float,var(--cb-float,#fff))] px-3">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: selectedSubscription ? subscriptionColor(selectedSubscription) : "#f7d11e" }} />
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                aria-label="Filter by subscription"
                className="max-w-[180px] cursor-pointer bg-transparent text-[10px] font-semibold text-[var(--subscription-text,var(--cb-text,#171717))] outline-none"
              >
                <option value="all">All subscriptions</option>
                {orderedSubscriptions.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))] bg-[var(--subscription-well,var(--cb-well,#f3f3f3))]/65 px-1 py-2 sm:px-2">
          {WEEKDAYS.map((day) => (
            <span key={day} className="text-center text-[9px] font-bold uppercase tracking-[.11em] text-[var(--subscription-faint,var(--cb-faint,#777))]">{day}</span>
          ))}
        </div>

        <div>
          {weekRows.map(({ week, spans, laneCount }) => {
            const displayed = spans.filter((span) => span.lane < 3);
            const hiddenCount = spans.length - displayed.length;
            const displayedLaneCount = Math.max(1, Math.min(3, laneCount));
            const totalRows = displayedLaneCount + (hiddenCount > 0 ? 1 : 0);
            return (
              <div key={iso(week[0]!)} className="border-b border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))] px-1.5 pb-2.5 pt-1.5 last:border-b-0 sm:px-2.5">
                <div className="grid grid-cols-7">
                  {week.map((date) => {
                    const key = iso(date);
                    const outside = date.getMonth() !== month.getMonth();
                    const isToday = key === todayISO;
                    return (
                      <div key={key} className="flex h-8 items-center px-1.5 sm:px-2">
                        <span className={"grid size-[22px] place-items-center rounded-full text-[10px] font-semibold tabular-nums transition " + (isToday ? "bg-[#f7d11e] text-[#171717] shadow-[0_1px_4px_rgba(247,209,30,.3)]" : outside ? "text-[var(--subscription-faint,var(--cb-faint,#777))]/45" : "text-[var(--subscription-muted,var(--cb-muted,#555))]")}>
                          {date.getDate()}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div
                  className="grid grid-cols-7 gap-y-[3px] px-0.5"
                  style={{ gridTemplateRows: "repeat(" + totalRows + ", 18px)" }}
                >
                  {displayed.map((span) => {
                    const color = subscriptionColor(span.sub);
                    const isMultiDay = span.endIndex > span.startIndex;
                    const leftRound = span.beginsHere || span.startIndex === 0;
                    const rightRound = span.endsHere || span.endIndex === 6;
                    return (
                      <button
                        key={span.sub.id}
                        type="button"
                        title={span.sub.name + " · " + periodDate(periodStart(span.sub)) + " → " + (span.sub.endDate ? periodDate(span.sub.endDate) : "Ongoing")}
                        aria-label={span.sub.name + ", " + periodDate(periodStart(span.sub)) + " to " + (span.sub.endDate ? periodDate(span.sub.endDate) : "ongoing")}
                        onClick={() => setSelectedEvent(span.sub)}
                        className="relative flex h-[18px] min-w-0 items-center overflow-hidden border-y border-transparent px-1.5 text-left text-[9px] font-semibold leading-none transition hover:brightness-95 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#171717]"
                        style={{
                          gridColumn: (span.startIndex + 1) + " / " + (span.endIndex + 2),
                          gridRow: span.lane + 1,
                          backgroundColor: color + "20",
                          borderColor: color + "38",
                          borderLeft: (leftRound ? "2px" : "0") + " solid " + color,
                          borderRight: (rightRound ? "2px" : "0") + " solid " + color,
                          borderRadius: (leftRound ? "6px" : "2px") + " " + (rightRound ? "6px" : "2px") + " " + (rightRound ? "6px" : "2px") + " " + (leftRound ? "6px" : "2px"),
                          color: "var(--subscription-text,var(--cb-text,#171717))",
                        }}
                      >
                        {(isMultiDay || span.beginsHere) && <span className="truncate">{span.sub.name}</span>}
                        {!isMultiDay && !span.beginsHere && <span className="truncate">{span.sub.name.slice(0, 1)}</span>}
                      </button>
                    );
                  })}
                  {hiddenCount > 0 && (
                    <span
                      className="flex items-center px-1 text-[9px] font-medium text-[var(--subscription-faint,var(--cb-faint,#777))]"
                      style={{ gridColumn: "1 / 8", gridRow: totalRows }}
                    >
                      +{hiddenCount} more overlapping {hiddenCount === 1 ? "period" : "periods"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))] bg-[var(--subscription-well,var(--cb-well,#f3f3f3))]/35 px-3.5 py-2.5 sm:px-5">
          <span className="flex items-center gap-2 text-[10px] font-medium text-[var(--subscription-muted,var(--cb-muted,#555))]">
            <i className="size-2 rounded-[2px] bg-[#f7d11e]" /> Active subscription period
          </span>
          <span className="text-[10px] text-[var(--subscription-faint,var(--cb-faint,#777))]">Select a period to view its details.</span>
        </footer>
      </section>

      {undated.length > 0 && (
        <section className="flex flex-wrap items-center gap-2 rounded-[12px] border border-dashed border-[var(--subscription-line-2,var(--cb-line-2,rgba(0,0,0,.16)))] bg-[var(--subscription-float,var(--cb-float,#fff))] px-3.5 py-3">
          <span className="mr-1 text-[10px] font-semibold text-[var(--subscription-muted,var(--cb-muted,#555))]">
            {undated.length} without a start date
          </span>
          {undated.slice(0, 5).map((sub) => (
            <button key={sub.id} type="button" onClick={() => onEdit(sub)} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[var(--subscription-well,var(--cb-well,#f3f3f3))] px-2.5 text-[10px] font-semibold text-[var(--subscription-text,var(--cb-text,#171717))] transition hover:bg-[#f7d11e]/25">
              <span className="size-1.5 rounded-full" style={{ backgroundColor: subscriptionColor(sub) }} />
              {sub.name}
              <Pencil size={10} aria-hidden="true" />
            </button>
          ))}
          {undated.length > 5 && <span className="text-[10px] text-[var(--subscription-faint,var(--cb-faint,#777))]">+{undated.length - 5}</span>}
        </section>
      )}

      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            className="fixed inset-0 z-[10000] grid place-items-center bg-black/45 p-4 backdrop-blur-[2px]"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedEvent(null)}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label={selectedEvent.name + " subscription period"}
              initial={{ opacity: 0, y: 10, scale: .98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: .98 }}
              transition={{ duration: .16 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-[360px] overflow-hidden rounded-[18px] border border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))] bg-[var(--subscription-float,var(--cb-float,#fff))] text-[var(--subscription-text,var(--cb-text,#171717))] shadow-[0_24px_70px_rgba(0,0,0,.28)]"
            >
              <div className="h-1" style={{ backgroundColor: subscriptionColor(selectedEvent) }} />
              <div className="p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <SubscriptionLogo name={selectedEvent.name} className="!size-10 !rounded-[11px]" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[14px] font-semibold">{selectedEvent.name}</h3>
                    <p className="mt-0.5 text-[10px] text-[var(--subscription-faint,var(--cb-faint,#777))]">{CYCLE_LABEL[selectedEvent.frequency]} · {money(selectedEvent.amount, selectedEvent.currency)}</p>
                  </div>
                  <button type="button" onClick={() => setSelectedEvent(null)} aria-label="Close" className="grid size-8 place-items-center rounded-full text-[var(--subscription-muted,var(--cb-muted,#555))] transition hover:bg-[var(--subscription-well,var(--cb-well,#f3f3f3))]">
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-[10px] border border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))] p-2.5">
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-[var(--subscription-faint,var(--cb-faint,#777))]">Start</p>
                    <p className="mt-1 text-[11px] font-semibold">{periodDate(periodStart(selectedEvent))}</p>
                  </div>
                  <div className="rounded-[10px] border border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))] p-2.5">
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-[var(--subscription-faint,var(--cb-faint,#777))]">End</p>
                    <p className="mt-1 text-[11px] font-semibold">{selectedEvent.endDate ? periodDate(selectedEvent.endDate) : "Ongoing"}</p>
                  </div>
                  <div className="rounded-[10px] border border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))] p-2.5">
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-[var(--subscription-faint,var(--cb-faint,#777))]">Duration</p>
                    <p className="mt-1 text-[11px] font-semibold">{periodDuration(periodStart(selectedEvent), selectedEvent.endDate ?? null)}</p>
                  </div>
                </div>

                {selectedEvent.note && <p className="mt-3 text-[11px] leading-5 text-[var(--subscription-muted,var(--cb-muted,#555))]">{selectedEvent.note}</p>}
                <div className="mt-4 flex gap-2">
                  <button type="button" onClick={() => { setSelectedEvent(null); onEdit(selectedEvent); }} className="h-9 flex-1 rounded-full bg-[#171717] px-4 text-[11px] font-semibold text-white transition hover:bg-[#333]">
                    Edit subscription
                  </button>
                  <button type="button" onClick={() => setSelectedEvent(null)} className="h-9 rounded-full border border-[var(--subscription-line-2,var(--cb-line-2,rgba(0,0,0,.16)))] px-4 text-[11px] font-semibold text-[var(--subscription-muted,var(--cb-muted,#555))] transition hover:bg-[var(--subscription-well,var(--cb-well,#f3f3f3))]">
                    Done
                  </button>
                </div>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
      {!loading && subscriptions.length === 0 && (
        <p className="py-6 text-center text-[12px] text-[var(--subscription-faint,var(--cb-faint,#777))]">No subscriptions yet. Add one to start your calendar.</p>
      )}
    </div>
  );
}
