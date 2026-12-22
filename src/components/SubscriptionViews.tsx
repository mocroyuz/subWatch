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
const EASE = [0.22, 1, 0.36, 1] as const;
const TILE = "bg-[var(--subscription-well,var(--cb-well,#f3f3f3))]";
const PANEL = "bg-[var(--subscription-float,var(--cb-float,#fff))]";
const LINE = "border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))]";
const DOT = { paid: "#00d2d3", due: "#ff4757" };
type PaymentFilter = "all" | "due" | "paid";
type CalendarPayment = { date: string; sub: TrackedSubscription };

const PAYMENT_FILTERS: { id: PaymentFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "due", label: "To pay" },
  { id: "paid", label: "Paid" },
];

export function CalendarView({ subscriptions, loading, onAdd, onEdit }: ViewProps & {
  onEdit: (sub: TrackedSubscription) => void;
}) {
  const today = startOfToday();
  const todayISO = iso(today);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [query, setQuery] = useState("");
  const [showAllPayments, setShowAllPayments] = useState(false);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const offset = (month.getDay() + 6) % 7;
  const length = new Date(year, monthIndex + 1, 0).getDate();
  const monthStart = new Date(year, monthIndex, 1);
  const monthEnd = new Date(year, monthIndex, length);
  const monthLabel = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const normalizedQuery = query.trim().toLowerCase();

  /* Every known charge in the selected month, grouped by date. */
  const byDay = useMemo(() => {
    const map = new Map<string, TrackedSubscription[]>();
    for (const sub of subscriptions) {
      for (const date of chargesBetween(sub, monthStart, monthEnd)) {
        const key = iso(date);
        if (sub.endDate && key > sub.endDate) continue;
        // Paused/cancelled subscriptions retain paid history, but have no future charge.
        if (!isBilled(sub) && !isPaid(sub, key)) continue;
        map.set(key, [...(map.get(key) ?? []), sub]);
      }
    }
    return map;
  }, [subscriptions, year, monthIndex, length]);

  const allPayments = useMemo<CalendarPayment[]>(
    () => [...byDay.entries()]
      .flatMap(([date, items]) => items.map((sub) => ({ date, sub })))
      .sort((a, b) => a.date.localeCompare(b.date) || a.sub.name.localeCompare(b.sub.name)),
    [byDay],
  );
  const paidPayments = allPayments.filter((item) => isPaid(item.sub, item.date));
  const duePayments = allPayments.filter((item) => !isPaid(item.sub, item.date));
  const monthTotal = totals(allPayments.map((item) => item.sub));
  const paidTotal = totals(paidPayments.map((item) => item.sub));
  const dueTotal = totals(duePayments.map((item) => item.sub));
  const paidPercent = allPayments.length ? Math.round((paidPayments.length / allPayments.length) * 100) : 0;

  const visiblePayments = allPayments.filter((item) => {
    const paid = isPaid(item.sub, item.date);
    const matchesStatus = paymentFilter === "all" ||
      (paymentFilter === "paid" && paid) ||
      (paymentFilter === "due" && !paid);
    const matchesQuery = !normalizedQuery || item.sub.name.toLowerCase().includes(normalizedQuery);
    return matchesStatus && matchesQuery;
  });
  const visibleByDay = new Map<string, TrackedSubscription[]>();
  for (const item of visiblePayments) {
    visibleByDay.set(item.date, [...(visibleByDay.get(item.date) ?? []), item.sub]);
  }

  const nextPayments = subscriptions
    .filter(isBilled)
    .map((sub) => ({ sub, date: nextCharge(sub) }))
    .filter((item): item is { sub: TrackedSubscription; date: Date } => item.date !== null)
    .filter((item) => !normalizedQuery || item.sub.name.toLowerCase().includes(normalizedQuery))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 4);

  const undated = subscriptions.filter((sub) =>
    isBilled(sub) && !sub.lastPaymentDate && !sub.nextRenewal
  );
  const openSubs = openDay ? visibleByDay.get(openDay) ?? [] : [];
  const openPaidCount = openDay
    ? openSubs.filter((sub) => isPaid(sub, openDay)).length
    : 0;
  const openDueCount = openSubs.length - openPaidCount;
  const openTotal = totals(openSubs.map((sub) => sub));

  const go = (next: Date) => {
    setOpenDay(null);
    setShowAllPayments(false);
    setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
  };

  useEffect(() => {
    if (!openDay) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenDay(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openDay]);

  const portal = typeof document !== "undefined"
    ? document.querySelector(".subscription-management") ?? document.body
    : null;
  const round = "grid size-9 place-items-center rounded-full " + TILE +
    " text-[var(--subscription-text,var(--cb-text,#171717))] transition hover:brightness-95";

  return (
    <div className="mx-auto flex w-full max-w-[860px] min-w-0 flex-col gap-5">
      <Heading title="Calendar" onAdd={onAdd} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Figure
          label="Scheduled this month"
          value={monthTotal}
          meta={allPayments.length + (allPayments.length === 1 ? " payment" : " payments")}
        />
        <Figure
          label="Paid"
          value={paidTotal}
          meta={paidPayments.length + " completed"}
        />
        <Figure
          label="Still to pay"
          value={dueTotal}
          meta={duePayments.length + " upcoming or due"}
        />
      </div>

      <section className={"rounded-[16px] border px-4 py-3.5 sm:px-5 " + LINE + " " + PANEL}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold">Monthly payment progress</p>
            <p className="subscription-faint mt-0.5 text-[11px]">
              {paidPayments.length} of {allPayments.length} payments marked as paid
            </p>
          </div>
          <span className="text-[14px] font-semibold tabular-nums">{paidPercent}%</span>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--subscription-well,var(--cb-well,#f3f3f3))]"
          role="progressbar"
          aria-label="Monthly payment progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={paidPercent}
        >
          <div
            className="h-full rounded-full bg-[#f7d11e] transition-[width] duration-300"
            style={{ width: paidPercent + "%" }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[10px]">
          <span className="subscription-muted">{paidPayments.length} paid</span>
          <span className="subscription-muted">{duePayments.length} remaining</span>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="subscription-well inline-flex rounded-full p-[3px] max-sm:w-full" role="group" aria-label="Filter calendar payments">
          {PAYMENT_FILTERS.map((filter) => {
            const count = filter.id === "all" ? allPayments.length :
              filter.id === "paid" ? paidPayments.length : duePayments.length;
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={paymentFilter === filter.id}
                onClick={() => setPaymentFilter(filter.id)}
                className={
                  "flex h-8 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition max-sm:flex-1 " +
                  (paymentFilter === filter.id
                    ? "bg-[var(--subscription-glass-3)] text-[var(--subscription-text,var(--cb-text,#171717))] shadow-[0_2px_8px_rgba(20,20,20,.08)]"
                    : "subscription-muted")
                }
              >
                {filter.label}
                <span className="text-[10px] opacity-65">{count}</span>
              </button>
            );
          })}
        </div>
        <label className="relative block w-full sm:w-[230px]">
          <Search size={14} className="subscription-faint pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a subscription"
            aria-label="Search payments by subscription"
            className="subscription-input !h-9 !pl-9 !text-[12px]"
          />
        </label>
      </div>

      <section className={"overflow-hidden rounded-[16px] border " + LINE + " " + PANEL}>
        <div className={"flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5 " + LINE}>
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                className={round}
                aria-label="Previous month"
                onClick={() => go(new Date(year, monthIndex - 1, 1))}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={round}
                aria-label="Next month"
                onClick={() => go(new Date(year, monthIndex + 1, 1))}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-[16px] font-semibold capitalize tracking-[-.025em]" aria-live="polite">
                {monthLabel}
              </h2>
              <p className="subscription-faint text-[10px]">
                {visiblePayments.length} {visiblePayments.length === 1 ? "payment shown" : "payments shown"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => go(new Date(today.getFullYear(), today.getMonth(), 1))}
            className="h-8 rounded-full border border-[var(--subscription-line-2,var(--cb-line-2,rgba(0,0,0,.16)))] px-3.5 text-[11px] font-semibold transition hover:border-[#f7d11e] hover:bg-[#f7d11e]/15"
          >
            Today
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 border-b px-2 py-2 sm:gap-2 sm:px-3">
          {WEEKDAYS.map((day) => (
            <span
              key={day}
              className="grid h-7 place-items-center rounded-full text-[10px] font-semibold uppercase tracking-wide subscription-muted"
            >
              {day}
            </span>
          ))}
        </div>

        <div key={year + "-" + monthIndex} className="grid grid-cols-7 gap-1.5 p-2 sm:gap-2 sm:p-3">
          {Array.from({ length: offset }, (_, index) => (
            <span key={"empty-" + index} aria-hidden="true" />
          ))}
          {Array.from({ length }, (_, index) => {
            const key = iso(new Date(year, monthIndex, index + 1));
            const dayPayments = visibleByDay.get(key) ?? [];
            const hasPayment = dayPayments.length > 0;
            const hasDue = dayPayments.some((sub) => !isPaid(sub, key));
            const isToday = key === todayISO;
            return (
              <motion.button
                key={key}
                layoutId={"day-" + key}
                type="button"
                disabled={!hasPayment}
                onClick={() => setOpenDay(key)}
                aria-label={
                  shortDate(parseISO(key)) +
                  (hasPayment ? ": " + dayPayments.map((sub) => sub.name).join(", ") : ", no payments")
                }
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={hasPayment ? { y: -2, scale: 1.025 } : undefined}
                transition={{ duration: 0.22, delay: index * 0.004, ease: EASE }}
                className={
                  "relative flex aspect-square min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-[12px] border p-1 transition " +
                  (isToday
                    ? "border-[#e3bd00] bg-[#f7d11e]/20 ring-1 ring-[#f7d11e]"
                    : "border-transparent " + TILE) +
                  (hasPayment ? " cursor-pointer hover:border-[var(--subscription-line-2,var(--cb-line-2,rgba(0,0,0,.16)))]" : " cursor-default")
                }
              >
                <span className={"absolute left-1.5 top-1.5 text-[10px] tabular-nums " + (isToday ? "font-bold text-[var(--subscription-text,var(--cb-text,#171717))]" : "subscription-muted")}>
                  {index + 1}
                </span>
                {hasPayment && (
                  <>
                    <SubscriptionLogo
                      name={dayPayments[0]!.name}
                      className="!size-6 !rounded-[7px] sm:!size-8 sm:!rounded-[9px]"
                    />
                    {dayPayments.length > 1 && (
                      <span className="absolute bottom-1 left-1.5 text-[9px] font-bold">
                        +{dayPayments.length - 1}
                      </span>
                    )}
                    <span
                      className="absolute right-1.5 top-1.5 size-1.5 rounded-full"
                      style={{ backgroundColor: hasDue ? DOT.due : DOT.paid }}
                      aria-hidden="true"
                    />
                  </>
                )}
              </motion.button>
            );
          })}
        </div>

        <div className={"flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 sm:px-5 " + LINE}>
          <div className="flex items-center gap-4 text-[10px]">
            <span className="flex items-center gap-1.5 subscription-muted">
              <i className="size-2 rounded-full" style={{ backgroundColor: DOT.due }} />
              To pay
            </span>
            <span className="flex items-center gap-1.5 subscription-muted">
              <i className="size-2 rounded-full" style={{ backgroundColor: DOT.paid }} />
              Paid
            </span>
          </div>
          <span className="subscription-faint text-[10px]">Select a day to see its payment details.</span>
        </div>
      </section>

      {allPayments.length === 0 && !loading && (
        <div className={"rounded-[14px] border border-dashed px-5 py-7 text-center " + LINE + " " + PANEL}>
          <CalendarDays size={22} className="subscription-faint mx-auto mb-2" aria-hidden="true" />
          <p className="text-[13px] font-semibold">No payments scheduled this month</p>
          <p className="subscription-muted mx-auto mt-1 max-w-[340px] text-[11px] leading-5">
            Add a payment date to one of your subscriptions and it will appear here automatically.
          </p>
          <button type="button" onClick={onAdd} className="subscription-btn subscription-btn-ink mx-auto mt-3 !h-8 !min-h-8 !px-3 !text-[11px]">
            <Plus size={13} aria-hidden="true" /> Add subscription
          </button>
        </div>
      )}

      {allPayments.length > 0 && visiblePayments.length === 0 && (
        <p className="subscription-muted rounded-[12px] border border-dashed px-4 py-5 text-center text-[12px]">
          No payments match this filter or search.
        </p>
      )}

      {visiblePayments.length > 0 && (
        <section className={"overflow-hidden rounded-[16px] border " + LINE + " " + PANEL}>
          <div className={"flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5 " + LINE}>
            <div>
              <h3 className="text-[13px] font-semibold">Payment activity</h3>
              <p className="subscription-faint mt-0.5 text-[10px]">
                {visiblePayments.length} {visiblePayments.length === 1 ? "payment" : "payments"} in {monthLabel}
              </p>
            </div>
            <span className="subscription-muted text-[10px]">Newest status by date</span>
          </div>
          <ul className="m-0 list-none divide-y divide-[var(--subscription-line)] p-0">
            {(showAllPayments ? visiblePayments : visiblePayments.slice(0, 6)).map((item) => {
              const paid = isPaid(item.sub, item.date);
              return (
                <li key={item.sub.id + "-" + item.date}>
                  <button
                    type="button"
                    onClick={() => setOpenDay(item.date)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[var(--subscription-well,var(--cb-well,#f3f3f3))] sm:px-5"
                  >
                    <SubscriptionLogo name={item.sub.name} className="!size-9 shrink-0 !rounded-[10px]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-semibold">{item.sub.name}</span>
                      <span className="subscription-faint mt-0.5 block text-[10px]">
                        {shortDate(parseISO(item.date))} · {CYCLE_LABEL[item.sub.frequency]}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-[12px] font-semibold">{money(item.sub.amount, item.sub.currency)}</span>
                      <span className={"mt-0.5 inline-flex items-center gap-1 text-[9px] font-semibold " + (paid ? "text-[#009b9c]" : "text-[#e04444]")}>
                        {paid ? <CheckCircle2 size={11} aria-hidden="true" /> : <Clock3 size={11} aria-hidden="true" />}
                        {paid ? "Paid" : "To pay"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {visiblePayments.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllPayments((value) => !value)}
              className={"w-full border-t px-4 py-2.5 text-[11px] font-semibold transition hover:bg-[var(--subscription-well,var(--cb-well,#f3f3f3))] " + LINE}
            >
              {showAllPayments ? "Show fewer payments" : "Show all " + visiblePayments.length + " payments"}
            </button>
          )}
        </section>
      )}

      {nextPayments.length > 0 && paymentFilter !== "paid" && (
        <section className={"rounded-[16px] border p-4 sm:p-5 " + LINE + " " + PANEL}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[13px] font-semibold">Next renewals</h3>
              <p className="subscription-faint mt-0.5 text-[10px]">Your next scheduled payments</p>
            </div>
            <Clock3 size={16} className="subscription-faint" aria-hidden="true" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {nextPayments.map(({ sub, date }) => (
              <div key={sub.id} className={"flex min-w-0 items-center gap-3 rounded-[12px] border px-3 py-2.5 " + LINE}>
                <SubscriptionLogo name={sub.name} className="!size-8 shrink-0 !rounded-[9px]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold">{sub.name}</p>
                  <p className="subscription-faint mt-0.5 text-[10px]">{shortDate(date)}</p>
                </div>
                <p className="shrink-0 text-[11px] font-semibold">{money(sub.amount, sub.currency)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {undated.length > 0 && (
        <section className={"rounded-[14px] border border-dashed p-4 " + LINE + " " + PANEL}>
          <p className="text-[11px] font-semibold">Missing a payment date</p>
          <p className="subscription-muted mt-0.5 text-[10px]">
            Add a last payment or next renewal date to display these subscriptions.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {undated.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => onEdit(sub)}
                className={"inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[10px] font-semibold " + TILE}
              >
                {sub.name}
                <Pencil size={10} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}

      {portal && (
        <AnimatePresence>
          {openDay && openSubs.length > 0 && createPortal(
            <div key="payment-detail" className="fixed inset-0 z-[10000] grid place-items-center p-4">
              <motion.button
                type="button"
                aria-label="Close payment details"
                className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpenDay(null)}
              />
              <motion.section
                layoutId={"day-" + openDay}
                role="dialog"
                aria-modal="true"
                aria-label={"Payments on " + shortDate(parseISO(openDay))}
                transition={{ duration: 0.32, ease: EASE }}
                className={"relative max-h-[80vh] w-full max-w-[390px] overflow-y-auto rounded-[18px] border shadow-[0_30px_60px_rgba(0,0,0,.3)] " + LINE + " " + PANEL}
              >
                <div className={"flex items-center justify-between border-b px-5 py-4 " + LINE}>
                  <div>
                    <p className="text-[15px] font-semibold">{shortDate(parseISO(openDay))}</p>
                    <p className="subscription-muted mt-0.5 text-[11px]">{openTotal}</p>
                    <p className="subscription-faint mt-1 text-[10px]">
                      {openPaidCount} paid · {openDueCount} to pay
                    </p>
                  </div>
                  <button type="button" autoFocus onClick={() => setOpenDay(null)} aria-label="Close" className={round}>
                    <X size={15} aria-hidden="true" />
                  </button>
                </div>
                <ul className="m-0 list-none divide-y divide-[var(--subscription-line)] p-0">
                  {openSubs.map((sub) => {
                    const paid = isPaid(sub, openDay);
                    return (
                      <li key={sub.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                        <SubscriptionLogo name={sub.name} className="!size-9 shrink-0 !rounded-[10px]" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-semibold">{sub.name}</p>
                          <p className="subscription-faint mt-0.5 text-[10px]">
                            {CYCLE_LABEL[sub.frequency]} · {paid ? "Paid" : "To pay"}
                          </p>
                          {sub.note && <p className="subscription-muted mt-1 text-[10px]">{sub.note}</p>}
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[12px] font-semibold">{money(sub.amount, sub.currency)}</p>
                          <span className={"mt-0.5 inline-flex items-center gap-1 text-[9px] font-semibold " + (paid ? "text-[#009b9c]" : "text-[#e04444]")}>
                            {paid ? <CheckCircle2 size={11} aria-hidden="true" /> : <Clock3 size={11} aria-hidden="true" />}
                            {paid ? "Paid" : "To pay"}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label={"Edit " + sub.name}
                          onClick={() => { setOpenDay(null); onEdit(sub); }}
                          className={round}
                        >
                          <Pencil size={13} aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className={"flex justify-end border-t p-3 " + LINE}>
                  <button type="button" onClick={() => setOpenDay(null)} className="subscription-btn subscription-btn-ink !h-8 !min-h-8 !px-4 !text-[11px]">
                    Done
                  </button>
                </div>
              </motion.section>
            </div>,
            portal,
          )}
        </AnimatePresence>
      )}
    </div>
  );
}

function periodStart(sub: TrackedSubscription) {
  return sub.startDate || sub.lastPaymentDate || null;
}
