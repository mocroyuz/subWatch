import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, CalendarDays, Pencil, Plus, Search, Trash2 } from "lucide-react";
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
const BRAND: Record<string, string> = {
  Netflix: "#E50914", Spotify: "#1DB954", Deezer: "#7C3AED", "YouTube Premium": "#FF0033",
  "Disney+": "#113CCF", "Amazon Prime": "#00A8E0", "iCloud+": "#5C9AE8", "Google One": "#4285F4",
  Dropbox: "#0061FF", "ChatGPT Plus": "#10A37F", "Claude Pro": "#D97757",
  "Gemini Advanced": "#4285F4", "Adobe Creative Cloud": "#EB1000", "Canva Pro": "#7D2AE8",
  "Xbox Game Pass": "#107C10", "PlayStation Plus": "#003791", Notion: "#777777",
};
const FALLBACK = ["#D9A900", "#8B5CF6", "#EC4899", "#14B8A6", "#64748B", "#FF6D00"];
function subscriptionColor(sub: TrackedSubscription) {
  if (sub.calendarColor && /^#[0-9a-f]{6}$/i.test(sub.calendarColor)) return sub.calendarColor;
  const hash = [...sub.name].reduce((v, c) => v + c.charCodeAt(0), 0);
  return BRAND[sub.name] ?? FALLBACK[hash % FALLBACK.length]!;
}

const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);
function addMonths(d: Date, n: number) {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
}
const monthsApart = (a: Date, b: Date) => (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();

/** Real calendar duration: "1 yr 3 mo", "2 mo 5 d", "12 days". */
function duration(from: Date, to: Date) {
  let months = monthsApart(from, to);
  if (addMonths(from, months) > to) months--;
  const days = daysBetween(addMonths(from, months), to);
  const y = Math.floor(months / 12), m = months % 12;
  if (y) return m ? y + " yr " + m + " mo" : y + " yr";
  if (m) return days ? m + " mo " + days + " d" : m + " mo";
  return days === 1 ? "1 day" : days + " days";
}

type Group = "ending" | "running" | "stopped";
const GROUPS: { id: Group; title: string }[] = [
  { id: "ending", title: "Ending" }, { id: "running", title: "Running" }, { id: "stopped", title: "Stopped" },
];

/** Next renewal calculated from the last payment and the selected billing cycle. */
function nextBillingDate(sub: TrackedSubscription): Date | null {
  if (!sub.lastPaymentDate || sub.frequency === "one_time") return null;
  const lastPayment = parseISO(sub.lastPaymentDate);
  if (sub.frequency === "weekly") {
    return new Date(lastPayment.getFullYear(), lastPayment.getMonth(), lastPayment.getDate() + 7);
  }
  return addMonths(lastPayment, STEP_MONTHS[sub.frequency]);
}

function lifecycle(sub: TrackedSubscription, today: Date) {
  const first = sub.startDate || sub.lastPaymentDate;
  if (!first) return null;

  const start = parseISO(first);
  // An explicitly entered end date always wins. Otherwise, show the end of the
  // period that was actually paid for, calculated from the most recent payment.
  const explicitEnd = sub.endDate ? parseISO(sub.endDate) : null;
  const calculatedEnd = explicitEnd ? null : nextBillingDate(sub);
  const end = explicitEnd ?? calculatedEnd;
  const halted = !isBilled(sub);
  const group: Group = end
    ? end < today ? "stopped" : (explicitEnd || halted) ? "ending" : "running"
    : halted ? "stopped" : "running";
  const known = !end && halted ? parseISO(sub.lastPaymentDate ?? first) : null;
  const until = known ?? (halted || explicitEnd ? end : today) ?? today;
  const length = start > today ? "Not started" : until > start ? duration(start, until) : "Unknown";
  const qualifier = halted || explicitEnd || (!sub.startDate && !end) ? "at least" : end ? "paid period" : "so far";

  return {
    sub,
    start,
    end,
    known,
    group,
    length,
    qualifier,
    exactStart: Boolean(sub.startDate),
    explicitEnd: Boolean(explicitEnd),
    calculatedEnd: Boolean(calculatedEnd),
  };
}
type Item = NonNullable<ReturnType<typeof lifecycle>>;

type Zoom = "6m" | "1y" | "all";
const ZOOMS: { id: Zoom; label: string }[] = [
  { id: "6m", label: "6 months" }, { id: "1y", label: "1 year" }, { id: "all", label: "All time" },
];
const COLS = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[180px_minmax(0,1fr)_104px]";
const HAIR = "border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))]";
const INK = "var(--subscription-text,var(--cb-text,#171717))";

export function CalendarView({ subscriptions, loading, onAdd, onEdit }: ViewProps & {
  onEdit: (sub: TrackedSubscription) => void;
}) {
  const today = startOfToday();
  const todayISO = iso(today);
  const [zoom, setZoom] = useState<Zoom>("1y");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  const items = useMemo(
    () => subscriptions.flatMap((s) => lifecycle(s, startOfToday()) ?? []),
    [subscriptions, todayISO],
  );
  const undated = subscriptions.filter((s) => !s.startDate && !s.lastPaymentDate);
  const ending = items.filter((i) => i.group === "ending").sort((a, b) => a.end!.getTime() - b.end!.getTime());
  const running = items.filter((i) => i.group === "running").length;

  /* Visible time window */
  const size = zoom === "6m" ? 6 : 12;
  let from = new Date(today.getFullYear(), today.getMonth() - size / 3 + (page * size) / 2, 1);
  let to = addMonths(from, size);
  if (zoom === "all") {
    const min = new Date(Math.min(today.getTime(), ...items.map((i) => i.start.getTime())));
    const max = new Date(Math.max(addMonths(today, 3).getTime(), ...items.map((i) => (i.end ?? today).getTime())));
    from = new Date(min.getFullYear(), min.getMonth(), 1);
    to = new Date(max.getFullYear(), max.getMonth() + 1, 1);
  }
  const x = (d: Date) => Math.min(100, Math.max(0, ((d.getTime() - from.getTime()) / (to.getTime() - from.getTime())) * 100));
  const count = monthsApart(from, to);
  const step = Math.ceil(count / 6);
  const ticks = Array.from({ length: Math.ceil(count / step) }, (_, i) => addMonths(from, i * step));

  const todayLine = today >= from && today < to && (
    <span className="absolute inset-y-0 w-px" style={{ left: String(x(today)) + "%", background: INK }} />
  );

  const renderTrack = (item: Item) => {
    const { sub, start, end, known } = item;
    const stop = end ?? known ?? to;
    const color = subscriptionColor(sub);
    const visible = start < to && stop >= from;
    const charges = chargesBetween(sub, from, to).filter((d) =>
      d >= start && d <= stop && (isBilled(sub) || isPaid(sub, iso(d))));
    const pastEnd = stop < today ? stop : today;
    const futureStart = start > today ? start : today;
    return (
      <span className="relative block h-7">
        {ticks.map((t) => <span key={iso(t)} className={"absolute inset-y-0 border-l " + HAIR} style={{ left: String(x(t)) + "%" }} />)}
        {visible && start < pastEnd && (
          <motion.span
            className="absolute top-2 h-3 origin-left"
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.5 }}
            style={{
              left: String(x(start)) + "%", width: String(x(pastEnd) - x(start)) + "%", background: color,
              borderRadius: start >= from ? "99px 0 0 99px" : 0,
            }}
          />
        )}
        {visible && stop > futureStart && (
          <span
            className="absolute top-2 h-3"
            style={{
              left: String(x(futureStart)) + "%", width: String(x(stop) - x(futureStart)) + "%",
              background: end ? color + "40" : "linear-gradient(90deg, " + color + "55, " + color + "00)",
              borderRadius: end && end < to ? "0 99px 99px 0" : 0,
            }}
          />
        )}
        {charges.length <= 30 && charges.map((d) => (
          <span key={iso(d)} title={shortDate(d) + ": " + money(sub.amount, sub.currency)}
            className="absolute top-[11px] size-1.5 -translate-x-1/2 rounded-full border"
            style={{ left: String(x(d)) + "%", borderColor: isPaid(sub, iso(d)) ? "#fff" : color, background: isPaid(sub, iso(d)) ? "#fff" : "transparent" }} />
        ))}
        {end && end >= from && end < to && (
          <span className="absolute top-1 h-5 w-[3px] -translate-x-1/2 rounded-full" style={{ left: String(x(end)) + "%", background: color }} />
        )}
        {todayLine}
        {!visible && <span className="subscription-faint absolute inset-0 grid place-items-center text-[11px]">Outside this period</span>}
      </span>
    );
  };

  const renderRow = (item: Item) => {
    const { sub, start, end, group, length, qualifier, exactStart } = item;
    const open = openId === sub.id;
    const upcomingCharge = isBilled(sub) && group !== "stopped" ? nextCharge(sub) : null;
    const next = upcomingCharge && (!end || upcomingCharge <= end) ? upcomingCharge : null;
    const left = end && end >= today ? daysBetween(today, end) : null;
    const endText = end
      ? item.explicitEnd
        ? (end < today ? "Ended " : "Ends ") + shortDate(end)
        : !isBilled(sub)
          ? (end < today ? "Access ended " : "Access until ") + shortDate(end)
          : (end < today ? "Paid through " : "Renews on ") + shortDate(end)
      : group === "stopped" ? sub.status[0]!.toUpperCase() + sub.status.slice(1) + ", no end date" : "No end date";
    return (
      <li key={sub.id} className={"border-t " + HAIR}>
        <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : sub.id)}
          className={COLS + " w-full py-3.5 text-left " + (group === "stopped" ? "opacity-70" : "")}>
          <span className="flex min-w-0 items-center gap-2.5">
            <SubscriptionLogo name={sub.name} className="!size-9 shrink-0 !rounded-[10px]" />
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold">{sub.name}</span>
              <span className="subscription-faint block truncate text-[12px]">{money(sub.amount, sub.currency)}, {CYCLE_LABEL[sub.frequency].toLowerCase()}</span>
            </span>
          </span>

          <span className="order-3 col-span-2 block min-w-0 sm:order-none sm:col-span-1">
            {renderTrack(item)}
            <span className="flex justify-between gap-3 text-[11.5px]">
              <span className="subscription-muted">{exactStart ? "Started" : "First known payment"} {shortDate(start)}</span>
              <span className={left !== null && left <= 30 ? "font-semibold text-red-600" : "subscription-muted"}>{endText}</span>
            </span>
          </span>

          <span className="block text-right">
            <span className="block text-[15px] font-semibold tracking-[-0.02em]">{length}</span>
            <span className="subscription-faint block text-[11.5px]">
              {left !== null ? (left === 0 ? "ends today" : left + " " + (left === 1 ? "day" : "days") + " left") : qualifier}
            </span>
          </span>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div className="overflow-hidden" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 text-[12.5px]">
                <p className="subscription-muted">
                  {next ? "Next charge on " + shortDate(next) + ". " : "No upcoming charge. "}
                  {sub.frequency !== "one_time" && money(sub.amount * PER_MONTH[sub.frequency] * 12, sub.currency) + " per year. "}
                  {sub.note}
                </p>
                <button type="button" className="subscription-btn subscription-btn-ink" onClick={() => onEdit(sub)}>
                  <Pencil size={13} aria-hidden="true" /> Edit dates
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </li>
    );
  };

  const nextEnd = ending[0];
  const arrow = "subscription-well grid size-8 place-items-center rounded-full disabled:opacity-30";

  return (
    <div className="mx-auto flex w-full max-w-[1080px] min-w-0 flex-col gap-4">
      <Heading title="Calendar" onAdd={onAdd} />
      <p className="subscription-muted text-[13.5px]">
        {loading ? "Loading…" : running + " running, " + ending.length + " ending."}
        {nextEnd && " " + nextEnd.sub.name + " ends first, on " + shortDate(nextEnd.end! ) + "."}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="subscription-well inline-flex rounded-full p-[3px]" role="group" aria-label="Time range">
          {ZOOMS.map((z) => (
            <button key={z.id} type="button" aria-pressed={zoom === z.id} onClick={() => { setZoom(z.id); setPage(0); }}
              className={"h-8 rounded-full px-3.5 text-[12.5px] font-semibold " + (zoom === z.id ? "bg-[var(--subscription-glass-3)] shadow-sm" : "subscription-muted")}>
              {z.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          <button type="button" className={arrow} disabled={zoom === "all"} aria-label="Earlier" onClick={() => setPage(page - 1)}><ChevronLeft size={15} /></button>
          <button type="button" className="subscription-well h-8 rounded-full px-3 text-[12px] font-semibold" onClick={() => setPage(0)}>Today</button>
          <button type="button" className={arrow} disabled={zoom === "all"} aria-label="Later" onClick={() => setPage(page + 1)}><ChevronRight size={15} /></button>
        </div>
      </div>

      <div className="subscription-pane px-4 py-3 sm:px-5">
        <div className={COLS} aria-hidden="true">
          <span className="hidden sm:block" />
          <span className="subscription-faint relative col-span-2 block h-6 overflow-hidden text-[11px] sm:col-span-1">
            {ticks.map((t, i) => (
              <span key={iso(t)} className="absolute whitespace-nowrap pl-1" style={{ left: String(x(t)) + "%" }}>
                {t.toLocaleDateString("en-GB", { month: "short" })}{(i === 0 || t.getMonth() < step) && " " + t.getFullYear()}
              </span>
            ))}
          </span>
          <span className="subscription-faint hidden text-right text-[11px] sm:block">Duration</span>
        </div>

        {GROUPS.map((g) => {
          const rows = g.id === "ending" ? ending : items.filter((i) => i.group === g.id).sort((a, b) => a.start.getTime() - b.start.getTime());
          if (!rows.length) return null;
          return (
            <section key={g.id}>
              <h2 className="pb-1.5 pt-4 text-[13px] font-semibold">{g.title}</h2>
              <ul className="m-0 list-none p-0">{rows.map(renderRow)}</ul>
            </section>
          );
        })}

        {!loading && subscriptions.length === 0 && (
          <p className="subscription-muted py-12 text-center text-[13px]">No subscriptions yet. Add one to see its timeline.</p>
        )}
      </div>

      {undated.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="subscription-muted text-[12.5px]">Add a start date to see:</span>
          {undated.map((sub) => (
            <button key={sub.id} type="button" onClick={() => onEdit(sub)} className="subscription-well inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold">
              {sub.name}<Pencil size={11} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
