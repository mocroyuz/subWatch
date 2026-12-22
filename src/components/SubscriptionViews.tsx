import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, CalendarDays, Pencil, Plus, Search, Trash2 } from "lucide-react";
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

const GAP = 3;
const PAST = "rgba(128,128,128,.22)";

const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);
function addMonths(d: Date, n: number) {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
}
function duration(from: Date, to: Date) {
  let months = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth();
  if (addMonths(from, months) > to) months--;
  const days = daysBetween(addMonths(from, months), to);
  const y = Math.floor(months / 12), m = months % 12;
  if (y) return m ? `${y} yr ${m} mo` : `${y} yr`;
  if (m) return days ? `${m} mo ${days} d` : `${m} mo`;
  return days === 1 ? "1 day" : `${days} days`;
}
/** Which year of the subscription (0, 1, 2…) a date falls in. */
function yearIndex(start: Date, date: Date) {
  let i = 0;
  while (addMonths(start, 12 * (i + 1)) <= date) i++;
  return i;
}

/** Today's date, refreshed so a cell turns grey even if the page stays open overnight. */
function useTodayISO() {
  const [today, setToday] = useState(() => iso(startOfToday()));
  useEffect(() => {
    const id = setInterval(() => setToday(iso(startOfToday())), 60_000);
    return () => clearInterval(id);
  }, []);
  return today;
}

const inDays = (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);

function SubscriptionGrid({ sub, todayISO, onEdit }: {
  sub: TrackedSubscription; todayISO: string; onEdit: (sub: TrackedSubscription) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const today = parseISO(todayISO);
  const start = parseISO((sub.startDate || sub.lastPaymentDate)!);
  const end = sub.endDate ? parseISO(sub.endDate) : null;
  const halted = !end && !isBilled(sub); // paused or cancelled, no end date
  let stop = end ?? (halted ? parseISO(sub.lastPaymentDate ?? sub.startDate!) : null);
  if (stop && stop < start) stop = start;

  const ref = today < start ? start : stop && today > stop ? stop : today;
  const current = yearIndex(start, ref);
  const lastPage = stop ? yearIndex(start, stop) : current + 1;
  const page = Math.min(picked ?? current, lastPage);

  const from = addMonths(start, 12 * page);
  const nextYear = addMonths(start, 12 * (page + 1));
  let to = new Date(nextYear.getFullYear(), nextYear.getMonth(), nextYear.getDate() - 1);
  if (stop && stop < to) to = stop;

  const offset = (from.getDay() + 6) % 7;
  const days = Array.from({ length: daysBetween(from, to) + 1 }, (_, i) =>
    new Date(from.getFullYear(), from.getMonth(), from.getDate() + i));
  const columns = Math.ceil((offset + days.length) / 7);

  const labels: { col: number; text: string }[] = [];
  days.forEach((d, i) => {
    if (i > 0 && d.getDate() !== 1) return;
    const col = Math.floor((offset + i) / 7);
    const previous = labels[labels.length - 1];
    if (previous && col - previous.col < 3) labels.pop();
    labels.push({ col, text: d.toLocaleDateString("en-GB", { month: "short" }) });
  });

  const charges = new Set(chargesBetween(sub, from, to).map(iso).filter((d) => isBilled(sub) || isPaid(sub, d)));
  const color = subscriptionColor(sub);

  // The whole grid always fits: cells follow the card width, and narrow screens stack it in blocks.
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const usable = width || 600;
  const blocks = Math.ceil(columns / Math.max(13, Math.floor(usable / 11)));
  const perBlock = Math.ceil(columns / blocks);
  const cell = Math.max(5, Math.min(19, Math.floor(usable / perBlock) - GAP));
  const step = cell + GAP;
  const slots: (Date | null)[] = [...Array<null>(offset).fill(null), ...days];

  let headline = duration(start, today);
  let caption = sub.startDate ? "so far" : "at least";
  if (start > today) {
    headline = `In ${daysBetween(today, start)} d`;
    caption = "not started";
  } else if (halted) {
    headline = stop! > start ? duration(start, stop!) : "Unknown";
    caption = sub.status;
  } else if (end) {
    headline = duration(start, end);
    const left = daysBetween(today, end) + 1;
    caption = left > 0 ? `${left} ${left === 1 ? "day" : "days"} left` : "ended";
  }

  const passedShare = Math.round((days.filter((d) => d < today).length / days.length) * 100);
  const scope = end && lastPage === 0 ? "of the subscription" : "of this year";
  const upcoming = start <= today && isBilled(sub) ? nextCharge(sub) : null;
  const next = upcoming && (!end || upcoming <= end) ? upcoming : null;
  const picking = selected && selected >= iso(from) && selected <= iso(to) ? selected : null;

  const arrow = "grid size-7 shrink-0 place-items-center rounded-full transition hover:bg-[var(--subscription-well)] disabled:opacity-30";
  const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);
  const facts = [
    { label: sub.startDate ? "Start" : "First payment", value: shortDate(start), detail: "" },
    { label: "End", value: end ? shortDate(end) : "Not set", detail: "" },
    { label: "Next charge", value: next ? capital(inDays(daysBetween(today, next))) : "None", detail: next ? shortDate(next) : "" },
  ];
  const share = halted ? 100 : start > today ? 0 : passedShare;

  return (
    <article className="subscription-pane min-w-0 p-4 sm:p-6">
      <header className="flex items-center gap-3">
        <SubscriptionLogo name={sub.name} className="!size-11 shrink-0 !rounded-[13px]" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[16px] font-semibold tracking-[-0.015em]">{sub.name}</h2>
          <p className="subscription-muted truncate text-[12.5px]">{money(sub.amount, sub.currency)}, {CYCLE_LABEL[sub.frequency].toLowerCase()}</p>
        </div>
        <div className="text-right">
          <p className="text-[24px] font-semibold leading-none tracking-[-0.035em] max-sm:text-[18px]">{headline}</p>
          <p className="subscription-faint mt-1 text-[12px]">{caption}</p>
        </div>
        <button type="button" onClick={() => onEdit(sub)} aria-label={`Edit ${sub.name}`} className={`${arrow} subscription-muted self-start`}>
          <Pencil size={13} aria-hidden="true" />
        </button>
      </header>

      <div className="mt-4 h-[3px] rounded-full" style={{ background: `linear-gradient(90deg, ${color} ${100 - share}%, ${PAST} ${100 - share}%)` }} />

      <dl className="m-0 mt-3 grid grid-cols-3 gap-3">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="subscription-faint text-[11px] font-semibold">{f.label}</dt>
            <dd className="m-0 mt-0.5 text-[13.5px] font-semibold">{f.value}</dd>
            {f.detail && <dd className="subscription-faint m-0 text-[11.5px]">{f.detail}</dd>}
          </div>
        ))}
      </dl>

      <div className="mt-4 flex gap-2 rounded-[16px] p-3 sm:p-4" style={{ background: `${color}0F` }}>
        <div className="subscription-faint flex shrink-0 flex-col gap-3 text-[10px]" aria-hidden="true">
          {Array.from({ length: blocks }, (_, b) => (
            <div key={b} className="grid pt-5" style={{ gridTemplateRows: `repeat(7, ${cell}px)`, rowGap: GAP }}>
              {["Mon", "", "Wed", "", "Fri", "", ""].map((d, i) => <span key={i} style={{ lineHeight: `${cell}px` }}>{d}</span>)}
            </div>
          ))}
        </div>
        <div
          ref={gridRef}
          role="img"
          aria-label={`${sub.name}: ${days.filter((d) => !halted && d >= today).length} days remaining in this view`}
          className="flex min-w-0 flex-1 flex-col gap-3"
        >
          {Array.from({ length: blocks }, (_, b) => (
            <div key={b}>
              <div className="subscription-muted relative h-5 text-[11px] font-medium" aria-hidden="true">
                {labels
                  .filter((l) => l.col >= b * perBlock && l.col < (b + 1) * perBlock)
                  .map((l) => <span key={l.col} className="absolute" style={{ left: (l.col - b * perBlock) * step }}>{l.text}</span>)}
              </div>
              <div className="grid grid-flow-col justify-start" style={{ gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoColumns: cell, gap: GAP }}>
                {slots.slice(b * perBlock * 7, (b + 1) * perBlock * 7).map((d, i) => {
                  if (!d) return <span key={`pad-${i}`} />;
                  const key = iso(d);
                  const passed = halted || d < today;
                  return (
                    <span
                      key={key}
                      title={`${shortDate(d)}${charges.has(key) ? `, charge ${money(sub.amount, sub.currency)}` : ""}`}
                      onClick={() => setSelected(selected === key ? null : key)}
                      className="cursor-pointer transition-transform hover:scale-125"
                      style={{
                        borderRadius: Math.round(cell / 3.5),
                        background: passed ? PAST : color,
                        boxShadow: key === todayISO ? "0 0 0 2px var(--subscription-text, #171717)" : undefined,
                        outline: key === picking ? `2px solid ${color}` : undefined,
                        outlineOffset: 2,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <footer className="mt-3 flex min-h-7 flex-wrap items-center justify-between gap-2 text-[12px]">
        <p className="subscription-muted" aria-live="polite">
          {picking ? (
            <>
              <b>{shortDate(parseISO(picking))}</b>: day {daysBetween(start, parseISO(picking)) + 1},{" "}
              {halted || picking < todayISO ? "passed" : picking === todayISO ? "today" : "remaining"}
              {charges.has(picking) && `, charge of ${money(sub.amount, sub.currency)}`}
            </>
          ) : halted ? "Stopped" : start > today ? "Not started yet" : `${passedShare}% ${scope} passed`}
        </p>
        {lastPage > 0 && (
          <span className="subscription-faint flex items-center gap-1">
            <button type="button" className={arrow} disabled={page === 0} aria-label="Previous year" onClick={() => setPicked(page - 1)}><ChevronLeft size={14} /></button>
            {shortDate(from)} to {shortDate(to)}
            <button type="button" className={arrow} disabled={page === lastPage} aria-label="Next year" onClick={() => setPicked(page + 1)}><ChevronRight size={14} /></button>
          </span>
        )}
      </footer>
    </article>
  );
}

const VIEWS = [["all", "All"], ["active", "Active"], ["stopped", "Stopped"]] as const;

export function CalendarView({ subscriptions, loading, onEdit }: ViewProps & {
  onEdit: (sub: TrackedSubscription) => void;
}) {
  const todayISO = useTodayISO();
  const today = parseISO(todayISO);
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("all");
  const isStopped = (s: TrackedSubscription) => !isBilled(s) || Boolean(s.endDate && s.endDate < todayISO);
  const active = subscriptions.filter((s) => !isStopped(s));

  const charges = active
    .flatMap((s) => {
      const date = nextCharge(s);
      return date && (!s.endDate || iso(date) <= s.endDate) ? [{ sub: s, date }] : [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const soonest = new Map(charges.map((c) => [c.sub.id, c.date.getTime()]));
  // Real end dates come first, whatever the status: a cancelled plan can still be running until its end.
  const realEnds = subscriptions
    .filter((s) => s.endDate && s.endDate >= todayISO)
    .map((s) => ({ sub: s, date: parseISO(s.endDate!), real: true }));
  // With no end date anywhere, use the end of each running subscription's current year (the end of its grid).
  const yearEnds = active.flatMap((s) => {
    const firstDay = s.startDate || s.lastPaymentDate;
    if (!firstDay) return [];
    const start = parseISO(firstDay);
    const anniversary = addMonths(start, 12 * (yearIndex(start, start > today ? start : today) + 1));
    const date = new Date(anniversary.getFullYear(), anniversary.getMonth(), anniversary.getDate() - 1);
    return [{ sub: s, date, real: false }];
  });
  const ending = (realEnds.length ? realEnds : yearEnds).sort((a, b) => a.date.getTime() - b.date.getTime())[0];
  const first = charges[0];

  // Soonest charge first, then the others by name.
  const shown = subscriptions
    .filter((s) => (s.startDate || s.lastPaymentDate) && (view === "all" || (view === "stopped") === isStopped(s)))
    .sort((a, b) => (soonest.get(a.id) ?? Infinity) - (soonest.get(b.id) ?? Infinity) || a.name.localeCompare(b.name));
  const undated = subscriptions.filter((s) => !s.startDate && !s.lastPaymentDate);
  const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

  return (
    <div className="mx-auto flex w-full max-w-[900px] min-w-0 flex-col gap-4">
      <h1 className="text-[28px] font-semibold leading-none tracking-[-0.025em]">Calendar</h1>

      {subscriptions.length === 0 ? (
        <p className="subscription-muted py-12 text-center text-[13px]">
          {loading ? "Loading…" : "No subscriptions yet. Add one from Subscriptions to see its days."}
        </p>
      ) : (
        <>
          <dl className="subscription-pane m-0 grid divide-[var(--subscription-line)] max-sm:divide-y sm:grid-cols-3 sm:divide-x">
            {[
              { label: "Per month", value: totals(active.map((s) => ({ amount: s.amount * PER_MONTH[s.frequency], currency: s.currency }))), meta: `${active.length} active` },
              { label: "Next charge", value: first ? capital(inDays(daysBetween(today, first.date))) : "—", meta: first ? `${first.sub.name}, ${money(first.sub.amount, first.sub.currency)}` : "No payment date yet" },
              { label: "Next to end", value: ending ? capital(inDays(daysBetween(today, ending.date))) : "—", meta: ending ? `${ending.sub.name}, ${ending.real ? "ends" : "year ends"} ${shortDate(ending.date)}` : "No start date yet" },
            ].map((f) => (
              <div key={f.label} className="min-w-0 px-5 py-4">
                <dt className="subscription-muted text-[12px] font-semibold">{f.label}</dt>
                <dd className="m-0 mt-1 truncate text-[24px] font-semibold tracking-[-0.03em]">{f.value}</dd>
                <dd className="subscription-faint m-0 truncate text-[12.5px]">{f.meta}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <div className="subscription-well inline-flex rounded-full p-[3px]" role="group" aria-label="Filter by status">
              {VIEWS.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
                  className={`h-8 rounded-full px-4 text-[12.5px] font-semibold transition ${view === id ? "bg-[var(--subscription-glass-3)] shadow-sm" : "subscription-muted"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {shown.map((s) => <SubscriptionGrid key={s.id} sub={s} todayISO={todayISO} onEdit={onEdit} />)}
          {shown.length === 0 && <p className="subscription-muted py-8 text-center text-[13px]">Nothing to show here.</p>}
        </>
      )}

      {undated.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="subscription-muted text-[12.5px]">Add a start date to see:</span>
          {undated.map((s) => (
            <button key={s.id} type="button" onClick={() => onEdit(s)} className="subscription-well inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold">
              {s.name}<Pencil size={11} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
