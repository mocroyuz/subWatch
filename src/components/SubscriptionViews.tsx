import { useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { SubscriptionLogo } from "./dashboard/subscriptionLogos";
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

/** Every charge date of a subscription between `from` and `to`, both included. */
function chargesBetween(sub: TrackedSubscription, from: Date, to: Date): Date[] {
  if (!sub.nextRenewal) return [];
  const anchor = parseISO(sub.nextRenewal);
  const out: Date[] = [];
  for (let k = 0; k < 2000; k++) {
    let date: Date;
    if (sub.frequency === "one_time") date = anchor;
    else if (sub.frequency === "weekly") date = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + 7 * k);
    else {
      // Keep the anchor day, clamped to short months (31 Jan → 28 Feb → 31 Mar).
      const month = anchor.getMonth() + STEP_MONTHS[sub.frequency] * k;
      const last = new Date(anchor.getFullYear(), month + 1, 0).getDate();
      date = new Date(anchor.getFullYear(), month, Math.min(anchor.getDate(), last));
    }
    if (date > to) break;
    if (date >= from) out.push(date);
    if (sub.frequency === "one_time") break;
  }
  return out;
}

function nextCharge(sub: TrackedSubscription): Date | null {
  const today = startOfToday();
  return chargesBetween(sub, today, new Date(today.getFullYear() + 2, today.getMonth(), today.getDate()))[0] ?? null;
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
      <button type="button" className="cb-btn cb-btn-ink" onClick={onAdd}>
        <Plus size={16} aria-hidden="true" /> Add
      </button>
    </div>
  );
}

function Figure({ label, value, meta }: { label: string; value: ReactNode; meta: string }) {
  return (
    <div className="cb-pane grid min-w-0 content-start gap-1.5 px-5 py-[18px] max-sm:p-4">
      <p className="cb-muted text-[12.5px] font-semibold">{label}</p>
      <p className="truncate text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] max-sm:text-[20px]">{value}</p>
      <p className="cb-faint truncate text-[12.5px]">{meta}</p>
    </div>
  );
}

function RenewalInput({ sub, onSetRenewal }: { sub: TrackedSubscription; onSetRenewal: ViewProps["onSetRenewal"] }) {
  return (
    <input
      // Re-mounts when the stored date changes.
      key={sub.nextRenewal ?? "none"}
      type="date"
      aria-label={`Next renewal date for ${sub.name}`}
      defaultValue={sub.nextRenewal ?? ""}
      // Saved on leaving the field: typing a year digit by digit must not save "0002".
      onBlur={(e) => {
        const value = e.target.value;
        if (value === (sub.nextRenewal ?? "") || (value && value < "2000-01-01")) return;
        onSetRenewal(sub.id, value || null);
      }}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      className="cb-input !h-9 !w-[150px] !rounded-[12px] !px-3 text-[12.5px]"
    />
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
          <Figure label="Next charge" value={upcoming ? shortDate(upcoming.date) : "—"} meta={upcoming ? `${upcoming.sub.name} · ${money(upcoming.sub.amount, upcoming.sub.currency)}` : "No renewal date set"} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="cb-well inline-flex rounded-full p-[3px] max-sm:w-full" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
              className={`h-8 rounded-full px-3.5 text-[12.5px] font-semibold max-sm:flex-1 ${filter === f.id ? "bg-[var(--cb-glass-3)] shadow-[0_2px_8px_rgba(20,40,56,.1)]" : "cb-muted"}`}>
              {f.label}
            </button>
          ))}
        </div>
        <label className="relative block w-[260px] max-sm:w-full">
          <Search size={15} className="cb-faint pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search subscriptions" className="cb-input !pl-10" />
        </label>
      </div>

      <div className="cb-pane overflow-hidden">
        {shown.length === 0 ? (
          <p className="cb-muted px-5 py-14 text-center text-[13px]">
            {loading ? "Loading…" : subscriptions.length === 0 ? "No subscriptions yet." : "Nothing matches."}
          </p>
        ) : (
          <ul className="m-0 list-none divide-y divide-[var(--cb-line)] p-0">
            {shown.map((sub) => (
              <li key={sub.id} className="cb-row flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5 max-sm:gap-x-3 max-sm:px-4">
                <SubscriptionLogo name={sub.name} className="h-10 w-10 shrink-0 rounded-[12px]" />
                <div className="min-w-0 flex-1 basis-[140px] max-sm:basis-0">
                  <p className="truncate text-[14px] font-semibold">{sub.name}</p>
                  <p className="cb-faint truncate text-[12px]">
                    {[CYCLE_LABEL[sub.frequency], sub.status === "active" ? "" : sub.status[0]!.toUpperCase() + sub.status.slice(1), sub.note].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <p className="w-[100px] text-right text-[14px] font-semibold max-sm:w-auto">{money(sub.amount, sub.currency)}</p>
                <div className="flex items-center gap-2 max-sm:order-last max-sm:w-full max-sm:justify-between">
                  <span className="cb-faint text-[12px] sm:sr-only">Renews on</span>
                  <RenewalInput sub={sub} onSetRenewal={onSetRenewal} />
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => onEdit(sub)} aria-label={`Edit ${sub.name}`} className="cb-muted grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--cb-well)]"><Pencil size={15} aria-hidden="true" /></button>
                  <button type="button" onClick={() => onDelete(sub)} aria-label={`Delete ${sub.name}`} className="cb-muted grid h-9 w-9 place-items-center rounded-full hover:bg-red-500/10 hover:text-red-600"><Trash2 size={15} aria-hidden="true" /></button>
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

export function CalendarView({ subscriptions, loading, onAdd, onSetRenewal }: ViewProps) {
  const [month, setMonth] = useState(() => new Date(startOfToday().getFullYear(), startOfToday().getMonth(), 1));
  const [selected, setSelected] = useState<string | null>(null);
  const todayISO = iso(startOfToday());

  const days = useMemo(() => {
    const offset = (month.getDay() + 6) % 7;
    const total = Math.ceil((offset + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7) * 7;
    return Array.from({ length: total }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - offset + i));
  }, [month]);

  const charges = useMemo(() => {
    const end = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    return subscriptions.filter(isBilled)
      .flatMap((sub) => chargesBetween(sub, month, end).map((date) => ({ sub, date: iso(date) })))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [subscriptions, month]);

  const undated = subscriptions.filter((s) => isBilled(s) && !s.nextRenewal);
  const listed = selected ? charges.filter((c) => c.date === selected) : charges;
  const title = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const go = (next: Date) => { setMonth(next); setSelected(null); };

  return (
    <div className="flex flex-col gap-4">
      <Heading title="Calendar" onAdd={onAdd} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="cb-pane overflow-hidden" aria-label={title}>
          <div className="flex items-center justify-between gap-3 px-5 py-4 max-sm:px-4">
            <h2 className="text-[17px] font-semibold tracking-[-.02em]" aria-live="polite">{title}</h2>
            <div className="flex gap-1.5">
              <button type="button" className="cb-btn cb-btn-sm" onClick={() => go(new Date(startOfToday().getFullYear(), startOfToday().getMonth(), 1))}>Today</button>
              <button type="button" className="cb-btn cb-btn-sm !w-[34px] !px-0" aria-label="Previous month" onClick={() => go(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={16} aria-hidden="true" /></button>
              <button type="button" className="cb-btn cb-btn-sm !w-[34px] !px-0" aria-label="Next month" onClick={() => go(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={16} aria-hidden="true" /></button>
            </div>
          </div>
          <div className="cb-faint grid grid-cols-7 border-y border-[var(--cb-line)] text-[12px] font-semibold">
            {WEEKDAYS.map((d) => <span key={d} className="px-2.5 py-2 max-sm:px-0 max-sm:text-center">{d}</span>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((date, i) => {
              const key = iso(date);
              const outside = date.getMonth() !== month.getMonth();
              const events = outside ? [] : charges.filter((c) => c.date === key);
              return (
                <button key={key} type="button" disabled={outside} aria-pressed={selected === key}
                  aria-label={`${shortDate(date)}${events.length ? `: ${events.map((e) => e.sub.name).join(", ")}` : ""}`}
                  onClick={() => setSelected(selected === key ? null : key)}
                  className={`flex min-h-[96px] min-w-0 flex-col items-stretch gap-1 border-[var(--cb-line)] p-1.5 text-left max-sm:min-h-[60px] max-sm:items-center ${i % 7 !== 6 ? "border-r" : ""} ${i < days.length - 7 ? "border-b" : ""} ${selected === key ? "bg-[var(--cb-well)]" : outside ? "" : "hover:bg-[var(--cb-surface-2)]"}`}>
                  <span className={`grid h-6 w-6 place-items-center rounded-full text-[12px] font-semibold ${key === todayISO ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : outside ? "cb-faint opacity-40" : ""}`}>{date.getDate()}</span>
                  {events.slice(0, 2).map((e) => (
                    <span key={e.sub.id} className="flex min-w-0 items-center gap-1.5 rounded-[8px] bg-[var(--cb-float)] p-1 text-[11.5px] font-semibold shadow-[var(--cb-shadow-lift)] max-sm:p-0 max-sm:shadow-none">
                      <SubscriptionLogo name={e.sub.name} className="!h-5 !w-5 shrink-0 !rounded-[6px]" />
                      <span className="truncate max-lg:hidden">{e.sub.name}</span>
                    </span>
                  ))}
                  {events.length > 2 && <span className="cb-faint px-1 text-[11px]">+{events.length - 2}</span>}
                </button>
              );
            })}
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-4">
          <section className="cb-pane p-5 max-sm:p-4" aria-label="Charges">
            <h2 className="text-[15px] font-semibold tracking-[-.02em]">{selected ? shortDate(parseISO(selected)) : "This month"}</h2>
            <p className="cb-muted mt-1 text-[12.5px]">
              {listed.length ? `${totals(listed.map((c) => c.sub))} · ${listed.length} ${listed.length === 1 ? "charge" : "charges"}` : loading ? "Loading…" : "Nothing due."}
            </p>
            {listed.length > 0 && (
              <ul className="m-0 mt-3 list-none divide-y divide-[var(--cb-line)] p-0">
                {listed.map((c) => (
                  <li key={`${c.sub.id}-${c.date}`} className="flex items-center gap-3 py-2.5">
                    <SubscriptionLogo name={c.sub.name} className="h-8 w-8 shrink-0 rounded-[10px]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold">{c.sub.name}</span>
                      <span className="cb-faint block text-[11.5px]">{parseISO(c.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>
                    </span>
                    <span className="text-[13px] font-semibold">{money(c.sub.amount, c.sub.currency)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {undated.length > 0 && (
            <section className="cb-pane p-5 max-sm:p-4" aria-label="Missing dates">
              <h2 className="text-[15px] font-semibold tracking-[-.02em]">Missing a date</h2>
              <p className="cb-muted mt-1 text-[12.5px]">Set the next renewal to place it on the calendar.</p>
              <ul className="m-0 mt-3 list-none divide-y divide-[var(--cb-line)] p-0">
                {undated.map((sub) => (
                  <li key={sub.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="min-w-0 truncate text-[13px] font-semibold">{sub.name}</span>
                    <RenewalInput sub={sub} onSetRenewal={onSetRenewal} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
