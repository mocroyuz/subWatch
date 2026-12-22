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
/* Remplace tout ce qui suit ce commentaire dans ton fichier d'origine. */
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const EASE = [0.22, 1, 0.36, 1] as const;
const TILE = "bg-[var(--subscription-well,var(--cb-well,#f3f3f3))]";
const PANEL = "bg-[var(--subscription-float,var(--cb-float,#fff))]";
const LINE = "border-[var(--subscription-line,var(--cb-line,rgba(0,0,0,.1)))]";
const DOT = { paid: "#00d2d3", due: "#ff4757" };

export function CalendarView({ subscriptions, loading, onAdd, onEdit }: ViewProps & {
  onEdit: (sub: TrackedSubscription) => void;
}) {
  const today = startOfToday();
  const todayISO = iso(today);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [openDay, setOpenDay] = useState<string | null>(null);

  const year = month.getFullYear();
  const m = month.getMonth();
  const offset = (month.getDay() + 6) % 7;
  const length = new Date(year, m + 1, 0).getDate();

  /* Every charge of the shown month, grouped by day. */
  const byDay = useMemo(() => {
    const map = new Map<string, TrackedSubscription[]>();
    for (const sub of subscriptions) {
      for (const date of chargesBetween(sub, new Date(year, m, 1), new Date(year, m, length))) {
        const key = iso(date);
        if (sub.endDate && key > sub.endDate) continue;
        // Paused and cancelled subscriptions keep their history, with no future charge.
        if (!isBilled(sub) && !isPaid(sub, key)) continue;
        map.set(key, [...(map.get(key) ?? []), sub]);
      }
    }
    return map;
  }, [subscriptions, year, m, length]);

  const all = [...byDay].flatMap(([date, subs]) => subs.map((sub) => ({ date, sub })));
  const left = all.filter((c) => !isPaid(c.sub, c.date)).map((c) => c.sub);
  const undated = subscriptions.filter((s) => isBilled(s) && !s.lastPaymentDate && !s.nextRenewal);
  const openSubs = openDay ? byDay.get(openDay) ?? [] : [];

  const go = (next: Date) => { setOpenDay(null); setMonth(next); };

  useEffect(() => {
    if (!openDay) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenDay(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openDay]);

  const portal = typeof document !== "undefined"
    ? document.querySelector(".subscription-management") ?? document.body
    : null;

  const round = `grid size-9 place-items-center rounded-full ${TILE} transition hover:brightness-95`;

  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col gap-5">
      <Heading title="Calendar" onAdd={onAdd} />

      <div className="flex items-end justify-between gap-3">
        <div aria-live="polite">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em]">
            {month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
          </h2>
          <p className="subscription-muted text-[13px]">
            {loading ? "Loading…" : `${totals(all.map((c) => c.sub))} this month, ${totals(left)} still to pay`}
          </p>
        </div>
        <div className="flex gap-1.5">
          <button type="button" className={round} aria-label="Previous month" onClick={() => go(new Date(year, m - 1, 1))}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button type="button" className={`h-9 rounded-full px-3.5 text-[12px] font-semibold ${TILE}`} onClick={() => go(new Date(today.getFullYear(), today.getMonth(), 1))}>
            Today
          </button>
          <button type="button" className={round} aria-label="Next month" onClick={() => go(new Date(year, m + 1, 1))}>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div>
        <div className="mb-1.5 grid grid-cols-7 gap-1.5 sm:gap-2">
          {WEEKDAYS.map((d) => (
            <span key={d} className={`grid h-7 place-items-center rounded-full text-[11px] font-semibold subscription-muted ${TILE}`}>{d}</span>
          ))}
        </div>

        <div key={`${year}-${m}`} className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: offset }, (_, i) => <span key={`empty-${i}`} />)}
          {Array.from({ length }, (_, i) => {
            const key = iso(new Date(year, m, i + 1));
            const subs = byDay.get(key) ?? [];
            const due = subs.some((s) => !isPaid(s, key));
            return (
              <motion.button
                key={key}
                layoutId={`day-${key}`}
                type="button"
                disabled={!subs.length}
                onClick={() => setOpenDay(key)}
                aria-label={`${shortDate(parseISO(key))}${subs.length ? `: ${subs.map((s) => s.name).join(", ")}` : ""}`}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={subs.length ? { scale: 1.08 } : undefined}
                transition={{ duration: 0.3, delay: i * 0.008, ease: EASE }}
                style={{ borderRadius: 14 }}
                className={`relative flex aspect-square min-w-0 flex-col items-center justify-end gap-1 pb-1.5 ${TILE} ${key === todayISO ? "ring-2 ring-[#f7d11e]" : ""} ${subs.length ? "cursor-pointer" : "cursor-default"}`}
              >
                {subs[0] && (
                  <>
                    <SubscriptionLogo name={subs[0].name} className="!size-6 !rounded-[7px] sm:!size-8 sm:!rounded-[9px]" />
                    <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full" style={{ backgroundColor: due ? DOT.due : DOT.paid }} />
                    {subs.length > 1 && <span className="absolute left-1.5 top-1 text-[9px] font-bold">+{subs.length - 1}</span>}
                  </>
                )}
                <span className={`text-[11px] leading-none tabular-nums ${key === todayISO ? "font-bold" : "subscription-muted font-medium"}`}>{i + 1}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="subscription-faint flex justify-center gap-5 text-[12px]">
        {([["To pay", DOT.due], ["Paid", DOT.paid]] as const).map(([label, color]) => (
          <span key={label} className="flex items-center gap-1.5">
            <i className="size-1.5 rounded-full" style={{ backgroundColor: color }} />{label}
          </span>
        ))}
      </div>

      {!loading && subscriptions.length === 0 && (
        <p className="subscription-muted text-center text-[13px]">No subscriptions yet. Add one to fill your calendar.</p>
      )}

      {undated.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="subscription-muted text-[12px]">Missing a payment date:</span>
          {undated.map((sub) => (
            <button key={sub.id} type="button" onClick={() => onEdit(sub)} className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold ${TILE}`}>
              {sub.name}<Pencil size={11} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {portal && createPortal(
        <AnimatePresence>
          {openDay && openSubs.length > 0 && (
            <div key="detail" className="fixed inset-0 z-[10000] grid place-items-center p-4">
              <motion.div
                className="absolute inset-0 bg-black/45 backdrop-blur-md"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setOpenDay(null)}
              />
              <motion.div
                layoutId={`day-${openDay}`}
                role="dialog"
                aria-modal="true"
                aria-label={`Charges on ${shortDate(parseISO(openDay))}`}
                transition={{ duration: 0.5, ease: EASE }}
                style={{ borderRadius: 22 }}
                className={`relative max-h-[80vh] w-full max-w-[360px] overflow-y-auto border shadow-[0_30px_60px_rgba(0,0,0,.35)] ${LINE} ${PANEL}`}
              >
                <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.12 }}>
                  <div className={`flex items-center justify-between border-b px-5 py-4 ${LINE}`}>
                    <div>
                      <p className="text-[16px] font-semibold">{shortDate(parseISO(openDay))}</p>
                      <p className="subscription-muted text-[12.5px]">{totals(openSubs)}</p>
                    </div>
                    <button type="button" autoFocus onClick={() => setOpenDay(null)} aria-label="Close" className={round}>
                      <X size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <ul className="m-0 list-none p-2">
                    {openSubs.map((sub) => {
                      const since = periodStart(sub);
                      return (
                        <li key={sub.id} className="flex items-center gap-3 px-3 py-2.5">
                          <SubscriptionLogo name={sub.name} className="!size-9 shrink-0 !rounded-[10px]" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[14px] font-semibold">{sub.name}</p>
                            <p className="subscription-faint text-[12px]">
                              {CYCLE_LABEL[sub.frequency]}, {isPaid(sub, openDay) ? "paid" : "to pay"}
                            </p>
                            {since && (
                              <p className="subscription-faint text-[12px]">
                                Since {shortDate(parseISO(since))}{sub.endDate ? `, ends ${shortDate(parseISO(sub.endDate))}` : ""}
                              </p>
                            )}
                            {sub.note && <p className="subscription-muted text-[12px]">{sub.note}</p>}
                          </div>
                          <p className="text-[14px] font-semibold">{money(sub.amount, sub.currency)}</p>
                          <button type="button" aria-label={`Edit ${sub.name}`} onClick={() => { setOpenDay(null); onEdit(sub); }} className={round}>
                            <Pencil size={13} aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </motion.div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        portal,
      )}
    </div>
  );
}

function periodStart(sub: TrackedSubscription) {
  return sub.startDate || sub.lastPaymentDate || null;
}
