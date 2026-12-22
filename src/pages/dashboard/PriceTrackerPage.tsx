import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Clock3,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { SubscriptionLogo } from "../../components/dashboard/subscriptionLogos";
import { InternationalPriceComparison } from "../../components/dashboard/InternationalPriceComparison";
import { useAuth } from "../../context/AuthContext";
import {
  listTrackedSubscriptions,
  saveTrackedSubscription,
  updateTrackedSubscriptionAmount,
} from "../../services/subscriptionService";
import type { TrackedSubscription, TrackedSubscriptionCycle } from "../../types";

type PriceHistoryEntry = {
  id: string;
  subscriptionId: string;
  service: string;
  previousAmount: number;
  currentAmount: number;
  currency: string;
  changedAt: string;
};

type Filter = "all" | "increased" | "decreased";
type DialogState =
  | { mode: "add" }
  | { mode: "edit"; subscription: TrackedSubscription }
  | null;

type PriceForm = {
  name: string;
  amount: string;
  currency: string;
  frequency: "weekly" | "monthly" | "yearly";
  note: string;
  lastPaymentDate: string;
};

const CURRENCIES = [
  { value: "EUR", label: "EUR · €" },
  { value: "USD", label: "USD · $" },
  { value: "GBP", label: "GBP · £" },
  { value: "CHF", label: "CHF" },
  { value: "CAD", label: "CAD · CA$" },
];

const FREQUENCIES = [
  { value: "weekly", label: "Every week" },
  { value: "monthly", label: "Every month" },
  { value: "yearly", label: "Every year" },
] as const;

const SERVICES = [
  "Netflix",
  "Spotify",
  "YouTube Premium",
  "Disney+",
  "Amazon Prime",
  "iCloud+",
  "ChatGPT Plus",
  "Adobe Creative Cloud",
  "Canva Pro",
  "Claude Pro",
  "Google One",
  "Fitness Park",
  "Basic-Fit",
  "Keepcool",
];

const emptyForm = (): PriceForm => ({
  name: "",
  amount: "",
  currency: "EUR",
  frequency: "monthly",
  note: "",
  lastPaymentDate: "",
});

const historyKey = (userId: string) => `subwatch-price-history:v1:${userId}`;

function readHistory(userId: string): PriceHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(historyKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is PriceHistoryEntry => (
      entry !== null
      && typeof entry === "object"
      && typeof entry.id === "string"
      && typeof entry.subscriptionId === "string"
      && typeof entry.service === "string"
      && typeof entry.previousAmount === "number"
      && typeof entry.currentAmount === "number"
      && typeof entry.currency === "string"
      && typeof entry.changedAt === "string"
    )).slice(0, 100);
  } catch {
    return [];
  }
}

function formatMoney(value: number, currency = "EUR"): string {
  try {
    return new Intl.NumberFormat("en-IE", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function previousCalendarMonthRange(reference = new Date()) {
  const start = new Date(reference.getFullYear(), reference.getMonth() - 1, 1);
  const end = new Date(reference.getFullYear(), reference.getMonth(), 0);
  const toISO = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  return { start: toISO(start), end: toISO(end) };
}

function monthlyEquivalent(subscription: TrackedSubscription): number {
  switch (subscription.frequency) {
    case "weekly":
      return subscription.amount * 52 / 12;
    case "monthly":
      return subscription.amount;
    case "quarterly":
      return subscription.amount / 3;
    case "yearly":
      return subscription.amount / 12;
    case "one_time":
      return 0;
  }
}

function billingLabel(frequency: TrackedSubscriptionCycle): string {
  switch (frequency) {
    case "weekly":
      return "per week";
    case "monthly":
      return "per month";
    case "quarterly":
      return "every 3 months";
    case "yearly":
      return "per year";
    case "one_time":
      return "one-time payment";
  }
}

function latestChanges(history: PriceHistoryEntry[]): Map<string, PriceHistoryEntry> {
  const result = new Map<string, PriceHistoryEntry>();
  for (const entry of [...history].sort(
    (a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime(),
  )) {
    if (!result.has(entry.subscriptionId)) result.set(entry.subscriptionId, entry);
  }
  return result;
}

const PRICE_TRACKER_THEME = `
.price-tracker-page {
  --cb-text: #171717;
  --cb-muted: #666666;
  --cb-faint: #777777;
  --cb-glass: rgba(255,255,255,.82);
  --cb-rim: rgba(255,255,255,.9);
  --cb-shadow: 0 12px 34px -28px rgba(0,0,0,.3);
  --cb-float: #ffffff;
  --cb-line: rgba(0,0,0,.09);
  --cb-well: #f3f3f3;
  --cb-primary: #333333;
  --cb-pill: #171717;
  --cb-on-pill: #ffffff;
  --cb-up: #444444;
  --cb-down: #555555;
  --cb-down-soft: #f3f3f3;
  --cb-up-soft: #f1f1f1;
  --cb-surface: #ffffff;
  --cb-line-2: rgba(0,0,0,.12);
  --cb-glass-3: rgba(231,231,231,.8);
  --cb-shadow-pop: 0 28px 90px -35px rgba(28,28,28,.5);
  --cb-primary-soft: rgba(247,209,30,.1);
  color: var(--cb-text);
}
.price-tracker-page .pt-panel {
  background: var(--cb-glass) !important;
  border-color: var(--cb-rim) !important;
  box-shadow: var(--cb-shadow) !important;
  backdrop-filter: blur(18px);
}
.price-tracker-page [class*="text-ink"] { color: var(--cb-text) !important; }
.price-tracker-page .text-ink-2 { color: var(--cb-muted) !important; }
.price-tracker-page .text-ink-3 { color: var(--cb-faint) !important; }
.price-tracker-page [class*="bg-white"] {
  background-color: var(--cb-float) !important;
}
.price-tracker-page [class*="border-white"],
.price-tracker-page [class*="border-[#171717]"] {
  border-color: var(--cb-line) !important;
}
.price-tracker-page [class*="divide-[#171717]"] > :not([hidden]) ~ :not([hidden]) {
  border-color: var(--cb-line) !important;
}
.price-tracker-page [class*="bg-[#f3f3f3]"],
.price-tracker-page [class*="bg-[#f3f3f3]"],
.price-tracker-page [class*="bg-[#f5f5f5]"] {
  background-color: var(--cb-well) !important;
  color: var(--cb-primary) !important;
}
.price-tracker-page [class*="bg-[#171717]"] {
  background-color: var(--cb-pill) !important;
  color: var(--cb-on-pill) !important;
  box-shadow: none !important;
}
.price-tracker-page [class*="bg-[#171717]"]:hover {
  background-color: color-mix(in srgb, var(--cb-pill) 86%, var(--cb-primary)) !important;
}
.price-tracker-page [class*="bg-[#555555]"] { background-color: var(--cb-primary) !important; }
.price-tracker-page [class*="text-[#333333]"],
.price-tracker-page [class*="text-[#555555]"],
.price-tracker-page [class*="text-[#555555]"] { color: var(--cb-primary) !important; }
.price-tracker-page [class*="text-[#444444]"] { color: var(--cb-up) !important; }
.price-tracker-page [class*="text-[#555555]"],
.price-tracker-page [class*="text-[#444444]"] { color: var(--cb-down) !important; }
.price-tracker-page [class*="bg-[#f3f3f3]"] {
  background-color: var(--cb-down-soft) !important;
}
.price-tracker-page [class*="bg-[#f1f1f1]"] {
  background-color: var(--cb-up-soft) !important;
}
.price-tracker-page [class*="bg-[#f3f3f3]"] {
  background-color: var(--cb-well) !important;
}
.price-tracker-page [class*="bg-[#fafafa]"] {
  background-color: var(--cb-float) !important;
}
.price-tracker-page [class*="bg-[#111111]"] {
  background-color: rgba(0, 0, 0, .62) !important;
}
.price-tracker-page input,
.price-tracker-page select {
  color: var(--cb-text) !important;
  background-color: var(--cb-surface) !important;
  border-color: var(--cb-line-2) !important;
}
.price-tracker-page input::placeholder { color: var(--cb-faint) !important; }
.price-tracker-page input:focus,
.price-tracker-page select:focus {
  border-color: var(--cb-primary) !important;
  box-shadow: 0 0 0 3px var(--cb-primary-soft);
}
.price-tracker-page .animate-pulse {
  background: linear-gradient(90deg, var(--cb-well) 25%, var(--cb-glass-3) 50%, var(--cb-well) 75%);
  background-size: 200% 100%;
}
.price-tracker-page article:hover {
  background-color: var(--cb-well) !important;
}
.price-tracker-page [class*="hover:bg-[#f3f3f3]"]:hover,
.price-tracker-page [class*="hover:bg-white"]:hover {
  background-color: var(--cb-well) !important;
}
.price-tracker-page .pt-dialog {
  background: var(--cb-float);
  border-color: var(--cb-line);
  box-shadow: var(--cb-shadow-pop);
}
`;

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Activity;
}) {
  return (
    <section className="pt-panel rounded-[20px] border border-white/80 bg-white/70 p-5 shadow-[0_12px_34px_-28px_rgba(0,0,0,.3)] backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] font-medium text-ink-3">{label}</p>
        <span className="grid size-9 place-items-center rounded-[12px] bg-[#f3f3f3] text-[#333333]">
          <Icon className="size-[17px]" strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-4 text-[26px] font-semibold tracking-[-.04em] tabular-nums text-ink">{value}</p>
      <p className="mt-1 text-[11px] text-ink-3">{detail}</p>
    </section>
  );
}

export function PriceTrackerPage() {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [history, setHistory] = useState<PriceHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [form, setForm] = useState<PriceForm>(emptyForm);
  const [formError, setFormError] = useState("");

  const loadData = useCallback(async () => {
    if (!user?.id) {
      setSubscriptions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [items] = await Promise.all([listTrackedSubscriptions()]);
      setSubscriptions(items);
      setHistory(readHistory(user.id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your tracked subscriptions.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const latestBySubscription = useMemo(() => latestChanges(history), [history]);
  const previousPeriod = useMemo(() => previousCalendarMonthRange(), []);
  const paidPreviousPeriod = useMemo(() => subscriptions.filter((subscription) => (
    Boolean(subscription.lastPaymentDate)
    && subscription.lastPaymentDate! >= previousPeriod.start
    && subscription.lastPaymentDate! <= previousPeriod.end
  )), [subscriptions, previousPeriod]);
  const monthlySpendByCurrency = useMemo(() => {
    const totals = new Map<string, number>();
    for (const subscription of paidPreviousPeriod.filter((item) => item.status === "active")) {
      totals.set(subscription.currency, (totals.get(subscription.currency) ?? 0) + monthlyEquivalent(subscription));
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1]);
  }, [paidPreviousPeriod]);
  const monthlySpendLabel = monthlySpendByCurrency.map(([currency, amount]) => formatMoney(amount, currency)).join(" + ") || "—";

  const visibleSubscriptions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return paidPreviousPeriod.filter((subscription) => {
      const latest = latestBySubscription.get(subscription.id);
      const matchesQuery = !normalizedQuery || subscription.name.toLocaleLowerCase().includes(normalizedQuery);
      const matchesFilter = filter === "all"
        || (filter === "increased" && latest !== undefined && latest.currentAmount > latest.previousAmount)
        || (filter === "decreased" && latest !== undefined && latest.currentAmount < latest.previousAmount);
      return matchesQuery && matchesFilter;
    });
  }, [paidPreviousPeriod, query, filter, latestBySubscription]);

  const chartData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const count = history.filter((entry) => {
        const changedAt = new Date(entry.changedAt);
        return changedAt.getFullYear() === date.getFullYear()
          && changedAt.getMonth() === date.getMonth();
      }).length;
      return {
        label: new Intl.DateTimeFormat("en-GB", { month: "short" }).format(date),
        count,
      };
    });
  }, [history]);

  const peakChanges = Math.max(1, ...chartData.map((item) => item.count));

  function openAddDialog() {
    setForm(emptyForm());
    setFormError("");
    setDialog({ mode: "add" });
  }

  function openEditDialog(subscription: TrackedSubscription) {
    setForm({
      ...emptyForm(),
      amount: String(subscription.amount),
      currency: subscription.currency,
    });
    setFormError("");
    setDialog({ mode: "edit", subscription });
  }

  function closeDialog() {
    if (saving) return;
    setDialog(null);
    setFormError("");
  }

  function recordPriceChange(
    subscription: TrackedSubscription,
    nextAmount: number,
  ) {
    if (Math.abs(subscription.amount - nextAmount) < 0.005 || !user?.id) return;

    const entry: PriceHistoryEntry = {
      id: `price-${Date.now()}`,
      subscriptionId: subscription.id,
      service: subscription.name,
      previousAmount: subscription.amount,
      currentAmount: nextAmount,
      currency: subscription.currency,
      changedAt: new Date().toISOString(),
    };

    setHistory((current) => {
      const next = [entry, ...current].slice(0, 100);
      try {
        window.localStorage.setItem(historyKey(user.id), JSON.stringify(next));
      } catch {
        // The current session still shows the change if browser storage is unavailable.
      }
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog) return;

    const amount = Number(form.amount.trim().replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
      setFormError("Enter a valid price greater than zero.");
      return;
    }
    if (dialog.mode === "add" && !form.name.trim()) {
      setFormError("Enter the subscription name.");
      return;
    }
    if (dialog.mode === "add" && !form.lastPaymentDate) {
      setFormError("Enter the date of the last payment.");
      return;
    }
    if (dialog.mode === "add" && form.lastPaymentDate > new Date().toISOString().slice(0, 10)) {
      setFormError("The last payment date cannot be in the future.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      if (dialog.mode === "add") {
        const existing = subscriptions.find(
          (item) => item.name.trim().toLocaleLowerCase() === form.name.trim().toLocaleLowerCase(),
        );
        const result = await saveTrackedSubscription({
          name: form.name.trim(),
          amount,
          currency: form.currency,
          note: form.note,
          frequency: form.frequency,
          lastPaymentDate: form.lastPaymentDate,
        });
        if (existing && Math.abs(existing.amount - amount) >= 0.005) {
          recordPriceChange(existing, amount);
        }
        setSubscriptions((current) => {
          const index = current.findIndex((item) => item.id === result.subscription.id);
          if (index < 0) return [...current, result.subscription];
          return current.map((item) => item.id === result.subscription.id ? result.subscription : item);
        });
      } else {
        const updated = await updateTrackedSubscriptionAmount(dialog.subscription.id, amount);
        recordPriceChange(dialog.subscription, amount);
        setSubscriptions((current) => current.map(
          (item) => item.id === updated.id ? updated : item,
        ));
      }
      setDialog(null);
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "The price could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  const recentHistory = history.slice(0, 6);
  const increases = history.filter((entry) => entry.currentAmount > entry.previousAmount).length;

  return (
    <div className="price-tracker-page space-y-6">
      <style>{PRICE_TRACKER_THEME}</style>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-.045em] text-ink sm:text-[32px]">
            Price Tracker
          </h1>
          <p className="mt-2 max-w-[620px] text-[13px] leading-6 text-ink-2">
            Subscriptions paid during the previous calendar month, based on each recorded last-payment date.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddDialog}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[13px] bg-[#171717] px-4 text-[13px] font-semibold text-white shadow-[0_8px_20px_-12px_rgba(0,0,0,.85)] transition hover:bg-[#333333] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
        >
          <Plus className="size-4" />
          Track a subscription
        </button>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard
          label="Paid last month"
          value={String(paidPreviousPeriod.length)}
          detail={new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(previousPeriod.start + "T12:00:00")) + " · recorded payments"}
          icon={Activity}
        />
        <MetricCard
          label="Monthly subscription cost"
          value={monthlySpendLabel}
          detail="Monthly equivalent of last month's paid services"
          icon={TrendingUp}
        />
        <MetricCard
          label="Price changes recorded"
          value={String(history.length)}
          detail={`${increases} price increases in this browser`}
          icon={Clock3}
        />
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,.85fr)]">
        <section className="pt-panel min-w-0 pt-panel overflow-hidden rounded-[21px] border border-white/80 bg-white/70 shadow-[0_12px_34px_-28px_rgba(0,0,0,.3)] backdrop-blur-xl">
          <div className="flex flex-col gap-4 border-b border-[#171717]/[.07] px-5 py-5 sm:px-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[14px] font-semibold text-ink">Your tracked prices</h2>
                <p className="mt-1 text-[11px] text-ink-3">Current price for each saved subscription</p>
              </div>
              <span className="rounded-full bg-[#f3f3f3] px-2.5 py-1 text-[10px] font-semibold text-[#333333]">
                {paidPreviousPeriod.length} paid last month
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search a subscription"
                  aria-label="Search subscriptions"
                  className="h-10 w-full rounded-[11px] border border-[#171717]/10 bg-white/80 pl-9 pr-3 text-[12px] text-ink outline-none transition placeholder:text-ink-3 focus:border-[#555555] focus:ring-2 focus:ring-[#555555]/10"
                />
              </label>
              <div className="flex items-center gap-1 rounded-[11px] bg-[#f3f3f3] p-1">
                {([
                  ["all", "All"],
                  ["increased", "Increased"],
                  ["decreased", "Decreased"],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                    aria-pressed={filter === value}
                    className={`rounded-[8px] px-3 py-1.5 text-[10px] font-semibold transition ${filter === value ? "bg-white text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-5 sm:p-6" aria-label="Loading tracked subscriptions">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-[76px] animate-pulse rounded-[13px] bg-[#f3f3f3]" />
              ))}
            </div>
          ) : error ? (
            <div className="px-6 py-12 text-center">
              <p className="text-[13px] font-semibold text-ink">Could not load your prices</p>
              <p className="mx-auto mt-1 max-w-md text-[12px] text-ink-3">{error}</p>
              <button type="button" onClick={() => void loadData()} className="mt-4 rounded-[10px] bg-[#171717] px-4 py-2 text-[12px] font-semibold text-white">
                Try again
              </button>
            </div>
          ) : paidPreviousPeriod.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="grid size-12 place-items-center rounded-[16px] bg-[#f3f3f3] text-[#333333]">
                <TrendingUp className="size-5" />
              </span>
              <h3 className="mt-4 text-[14px] font-semibold text-ink">No payments recorded last month</h3>
              <p className="mt-1 max-w-sm text-[12px] leading-5 text-ink-3">
                This page only includes subscriptions with a last-payment date in the previous calendar month. Add a subscription with its real payment date to see it here.
              </p>
              <button type="button" onClick={openAddDialog} className="mt-4 inline-flex h-10 items-center gap-2 rounded-[11px] bg-[#171717] px-4 text-[12px] font-semibold text-white transition hover:bg-[#333333]">
                <Plus className="size-4" />
                Add a paid subscription
              </button>
            </div>
          ) : visibleSubscriptions.length === 0 ? (
            <div className="px-6 py-12 text-center text-[12px] text-ink-3">
              No subscriptions match this search or filter.
            </div>
          ) : (
            <div className="divide-y divide-[#171717]/[.07]">
              {visibleSubscriptions.map((subscription) => {
                const latest = latestBySubscription.get(subscription.id);
                const change = latest ? latest.currentAmount - latest.previousAmount : 0;
                const raised = change > 0;
                const lowered = change < 0;
                return (
                  <article key={subscription.id} className="flex flex-col gap-3 px-5 py-4 transition hover:bg-white/50 sm:flex-row sm:items-center sm:px-6">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <SubscriptionLogo name={subscription.name} className="!h-10 !w-10 !rounded-[12px]" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-ink">{subscription.name}</p>
                        <p className="mt-0.5 truncate text-[11px] text-ink-3">{billingLabel(subscription.frequency)}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 items-center gap-4 sm:w-[250px]">
                      <div>
                        <p className="text-[9px] font-semibold uppercase tracking-[.12em] text-ink-3">Current price</p>
                        <p className="mt-1 text-[14px] font-semibold tabular-nums text-ink">{formatMoney(subscription.amount, subscription.currency)}</p>
                        <p className="text-[10px] text-ink-3">
                          {subscription.frequency === "one_time"
                            ? "One-time"
                            : `${formatMoney(monthlyEquivalent(subscription), subscription.currency)} / mo`}
                        </p>
                      </div>
                      <div className="min-w-0">
                        {latest ? (
                          <>
                            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold ${raised ? "text-[#555555]" : lowered ? "text-[#444444]" : "text-ink-3"}`}>
                              {raised ? <ArrowUpRight className="size-3.5" /> : lowered ? <ArrowDownRight className="size-3.5" /> : <Check className="size-3.5" />}
                              {raised ? "Price increased" : lowered ? "Price decreased" : "No change"}
                            </span>
                            <p className="mt-1 text-[11px] font-medium tabular-nums text-ink">
                              {raised ? "+" : ""}{formatMoney(change, subscription.currency)}
                            </p>
                            <p className="text-[10px] text-ink-3">{formatDate(latest.changedAt)}</p>
                          </>
                        ) : (
                          <>
                            <span className="text-[10px] font-medium text-ink-3">No changes yet</span>
                            <p className="mt-1 text-[10px] text-ink-3">Baseline saved</p>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditDialog(subscription)}
                      className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-[#171717]/10 bg-white/80 px-3 text-[11px] font-semibold text-ink-2 transition hover:border-[#555555]/40 hover:bg-[#f3f3f3] hover:text-ink"
                    >
                      <Activity className="size-3.5" />
                      Update price
                    </button>
                  </article>
                );
              })}
            </div>
          )}
          {!loading && !error && paidPreviousPeriod.length > 0 && (
            <div className="border-t border-[#171717]/[.07] px-5 py-3 text-[10px] text-ink-3 sm:px-6">
              Price updates are recorded when you enter a new amount.
            </div>
          )}
        </section>

        <div className="space-y-5">
          <section className="pt-panel rounded-[21px] border border-white/80 bg-white/70 p-5 shadow-[0_12px_34px_-28px_rgba(0,0,0,.3)] backdrop-blur-xl sm:p-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[14px] font-semibold text-ink">Price movement</h2>
                <p className="mt-1 text-[11px] text-ink-3">Recorded changes · last 6 months</p>
              </div>
              <span className="grid size-8 place-items-center rounded-[11px] bg-[#f3f3f3] text-[#333333]">
                <Activity className="size-4" />
              </span>
            </div>
            <div className="mt-6 flex h-[138px] items-end gap-3" role="img" aria-label="Number of recorded price changes in the last six months">
              {chartData.map((item) => (
                <div key={item.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-medium tabular-nums text-ink-3">{item.count || ""}</span>
                  <div className="flex h-[92px] w-full items-end rounded-t-[7px] bg-[#f3f3f3]">
                    <div
                      className="w-full rounded-t-[7px] bg-[#555555] transition-all"
                      style={{ height: item.count ? `${Math.max(10, (item.count / peakChanges) * 100)}%` : "3px" }}
                    />
                  </div>
                  <span className="text-[10px] text-ink-3">{item.label}</span>
                </div>
              ))}
            </div>
            {history.length === 0 && (
              <p className="mt-3 rounded-[10px] bg-[#f5f5f5] px-3 py-2.5 text-[10px] leading-4 text-ink-3">
                Your chart will fill in as you record price updates.
              </p>
            )}
          </section>


        </div>
      </div>

      <InternationalPriceComparison subscriptions={subscriptions} />

<section className="pt-panel overflow-hidden rounded-[21px] border border-white/80 bg-white/70 shadow-[0_12px_34px_-28px_rgba(0,0,0,.3)] backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-[#171717]/[.07] px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-[14px] font-semibold text-ink">Recent price changes</h2>
                <p className="mt-1 text-[11px] text-ink-3">Your latest recorded updates</p>
              </div>
              <Clock3 className="size-4 text-ink-3" />
            </div>
            {recentHistory.length === 0 ? (
              <div className="px-5 py-8 text-center sm:px-6">
                <span className="mx-auto grid size-9 place-items-center rounded-[12px] bg-[#f3f3f3] text-[#333333]">
                  <Clock3 className="size-4" />
                </span>
                <p className="mt-3 text-[12px] font-semibold text-ink">No price changes recorded</p>
                <p className="mt-1 text-[10px] leading-4 text-ink-3">
                  When a provider changes its price, update the amount to keep a record here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#171717]/[.07]">
                {recentHistory.map((entry) => {
                  const increased = entry.currentAmount > entry.previousAmount;
                  const difference = Math.abs(entry.currentAmount - entry.previousAmount);
                  return (
                    <div key={entry.id} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                      <span className={`grid size-8 shrink-0 place-items-center rounded-full ${increased ? "bg-[#f3f3f3] text-[#555555]" : "bg-[#f1f1f1] text-[#444444]"}`}>
                        {increased ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-semibold text-ink">{entry.service}</p>
                        <p className="text-[10px] text-ink-3">{formatDate(entry.changedAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-[11px] font-semibold tabular-nums ${increased ? "text-[#555555]" : "text-[#444444]"}`}>
                          {increased ? "+" : "−"}{formatMoney(difference, entry.currency)}
                        </p>
                        <p className="text-[9px] text-ink-3">
                          {formatMoney(entry.previousAmount, entry.currency)} → {formatMoney(entry.currentAmount, entry.currency)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

      <p className="text-[10px] leading-5 text-ink-3">
        Price changes are recorded when you update a subscription amount. Your price history is stored in this browser.
      </p>

      {dialog && (
        <div
          className="fixed inset-0 z-[80] grid place-items-center bg-[#111111]/35 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <form
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="price-dialog-title"
            className="pt-dialog w-full max-w-[440px] rounded-[23px] border border-white/80 bg-[#fafafa] p-5 shadow-[0_28px_90px_-35px_rgba(28,28,28,.5)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#555555]">
                  {dialog.mode === "add" ? "New price to track" : "Price update"}
                </p>
                <h2 id="price-dialog-title" className="mt-1 text-[19px] font-semibold tracking-[-.03em] text-ink">
                  {dialog.mode === "add" ? "Track a subscription" : `Update ${dialog.subscription.name}`}
                </h2>
                <p className="mt-1 text-[11px] leading-5 text-ink-3">
                  {dialog.mode === "add"
                    ? "Save the current price as your starting point."
                    : "Enter the new amount. The previous price will be added to your history."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                aria-label="Close"
                className="grid size-8 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-[#f3f3f3] hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {dialog.mode === "add" && (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-semibold text-ink-2">Subscription name</span>
                    <input
                      autoFocus
                      list="price-tracker-services"
                      value={form.name}
                      onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                      placeholder="e.g. Netflix"
                      maxLength={70}
                      className="h-11 w-full rounded-[11px] border border-[#171717]/12 bg-white px-3 text-[13px] text-ink outline-none focus:border-[#555555] focus:ring-2 focus:ring-[#555555]/10"
                    />
                    <datalist id="price-tracker-services">
                      {SERVICES.map((service) => <option key={service} value={service} />)}
                    </datalist>
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-semibold text-ink-2">Billing frequency</span>
                    <select
                      value={form.frequency}
                      onChange={(event) => setForm((current) => ({ ...current, frequency: event.target.value as PriceForm["frequency"] }))}
                      className="h-11 w-full rounded-[11px] border border-[#171717]/12 bg-white px-3 text-[13px] text-ink outline-none focus:border-[#555555]"
                    >
                      {FREQUENCIES.map((frequency) => (
                        <option key={frequency.value} value={frequency.value}>{frequency.label}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              <div className="grid grid-cols-[minmax(0,1fr)_112px] gap-3">
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-semibold text-ink-2">Price amount</span>
                  <input
                    autoFocus={dialog.mode === "edit"}
                    inputMode="decimal"
                    value={form.amount}
                    onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
                    placeholder="9.99"
                    className="h-11 w-full rounded-[11px] border border-[#171717]/12 bg-white px-3 text-[13px] tabular-nums text-ink outline-none focus:border-[#555555] focus:ring-2 focus:ring-[#555555]/10"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-semibold text-ink-2">Currency</span>
                  <select
                    value={form.currency}
                    disabled={dialog.mode === "edit"}
                    onChange={(event) => setForm((current) => ({ ...current, currency: event.target.value }))}
                    className="h-11 w-full rounded-[11px] border border-[#171717]/12 bg-white px-2 text-[12px] text-ink outline-none disabled:bg-[#f3f3f3] focus:border-[#555555]"
                  >
                    {CURRENCIES.map((currency) => (
                      <option key={currency.value} value={currency.value}>{currency.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              {dialog.mode === "add" && (
                <>
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-semibold text-ink-2">Last payment date</span>
                  <input type="date" max={new Date().toISOString().slice(0, 10)} required value={form.lastPaymentDate}
                    onChange={(event) => setForm((current) => ({ ...current, lastPaymentDate: event.target.value }))}
                    className="h-11 w-full rounded-[11px] border border-[#171717]/12 bg-white px-3 text-[13px] text-ink outline-none focus:border-[#555555]" />
                  <span className="text-[10px] text-ink-3">Only payments from the previous calendar month appear in this tracker.</span>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-semibold text-ink-2">Note <span className="font-normal text-ink-3">(optional)</span></span>
                  <input
                    value={form.note}
                    onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                    placeholder="A note about this subscription"
                    maxLength={160}
                    className="h-11 w-full rounded-[11px] border border-[#171717]/12 bg-white px-3 text-[13px] text-ink outline-none focus:border-[#555555]"
                  />
                </label>
                </>
              )}
            </div>

            {formError && (
              <p role="alert" className="mt-4 rounded-[10px] bg-[#f3f3f3] px-3 py-2 text-[11px] text-[#444444]">
                {formError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2 border-t border-[#171717]/[.08] pt-4">
              <button
                type="button"
                onClick={closeDialog}
                disabled={saving}
                className="h-10 rounded-[11px] px-4 text-[12px] font-semibold text-ink-2 transition hover:bg-[#f3f3f3] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-[11px] bg-[#171717] px-4 text-[12px] font-semibold text-white transition hover:bg-[#333333] disabled:cursor-wait disabled:opacity-60"
              >
                {saving ? "Saving…" : dialog.mode === "add" ? "Start tracking" : "Save price"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
