import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Clock3, History } from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Panel } from "../../components/ui/Panel";
import { listPriceHistory, type PriceHistoryRecord } from "../../services/financeService";
import { listTrackedSubscriptions } from "../../services/subscriptionService";
import type { TrackedSubscription } from "../../types";

const money = (amount: number, currency: string) => new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);
type HistoryItem = PriceHistoryRecord & { serviceName: string; previousAmount: number | null };

export function PriceHistoryPage() {
  const [history, setHistory] = useState<PriceHistoryRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setError("");
      const [prices, subs] = await Promise.all([listPriceHistory(), listTrackedSubscriptions()]);
      setHistory(prices);
      setSubscriptions(subs);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load price history.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const items = useMemo(() => {
    const names = new Map(subscriptions.map((sub) => [sub.id, sub.name]));
    const oldestFirst = [...history].sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
    const previous = new Map<string, number>();
    const enriched: HistoryItem[] = oldestFirst.map((item) => {
      const previousAmount = previous.has(item.subscription_id) ? previous.get(item.subscription_id)! : null;
      previous.set(item.subscription_id, Number(item.amount));
      return { ...item, amount: Number(item.amount), serviceName: names.get(item.subscription_id) ?? "Subscription", previousAmount };
    });
    return enriched.reverse();
  }, [history, subscriptions]);
  const increases = items.filter((item) => item.previousAmount !== null && item.amount > item.previousAmount).length;
  const decreases = items.filter((item) => item.previousAmount !== null && item.amount < item.previousAmount).length;

  return (
    <>
      <PageHeader title="Price history" description="A timeline of subscription prices recorded by your account. New subscriptions and saved price changes are recorded automatically." />
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-white/70 p-4"><p className="text-xs text-ink-3">Recorded entries</p><p className="mt-1 text-2xl font-semibold text-ink">{loading ? "…" : items.length}</p></div>
        <div className="rounded-xl border border-line bg-white/70 p-4"><p className="text-xs text-ink-3">Recorded increases</p><p className="mt-1 text-2xl font-semibold text-ink">{loading ? "…" : increases}</p></div>
        <div className="rounded-xl border border-line bg-white/70 p-4"><p className="text-xs text-ink-3">Recorded decreases</p><p className="mt-1 text-2xl font-semibold text-ink">{loading ? "…" : decreases}</p></div>
      </div>
      <Panel title="Price timeline" description="Only events recorded after price-history tracking was enabled are shown." flush>
        {loading ? <p className="px-5 py-10 text-sm text-ink-3">Loading history…</p> : items.length === 0 ? (
          <div className="px-5 py-12 text-center"><History className="mx-auto size-8 text-ink-3" /><p className="mt-3 text-sm font-medium text-ink">No price history yet</p><p className="mt-1 text-xs text-ink-3">Add a subscription or update a saved price. Its price will appear here.</p></div>
        ) : (
          <ul className="divide-y divide-line">{items.map((item) => {
            const delta = item.previousAmount === null ? null : item.amount - item.previousAmount;
            const increased = delta !== null && delta > 0;
            const decreased = delta !== null && delta < 0;
            return <li key={item.id} className="flex items-center gap-3 px-4 py-4 sm:px-5">
              <span className={"inline-grid size-9 shrink-0 place-items-center rounded-xl " + (increased ? "bg-[#fbefed] text-[#ae5140]" : decreased ? "bg-[#eaf5ee] text-[#28704b]" : "bg-[#edf2ee] text-ink-2")}>
                {increased ? <ArrowUpRight className="size-4" /> : decreased ? <ArrowDownRight className="size-4" /> : <Clock3 className="size-4" />}
              </span>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{item.serviceName}</p><p className="mt-0.5 text-xs text-ink-3">{new Date(item.recorded_at).toLocaleString("en-GB")} · {item.source}</p>{item.note && <p className="mt-1 text-xs text-ink-3">{item.note}</p>}</div>
              <div className="text-right"><p className="text-sm font-semibold tabular-nums text-ink">{money(item.amount, item.currency)}</p>{delta !== null && <p className={"text-[11px] font-medium tabular-nums " + (increased ? "text-[#ae5140]" : decreased ? "text-[#28704b]" : "text-ink-3")}>{delta > 0 ? "+" : ""}{money(delta, item.currency)}</p>}</div>
            </li>;
          })}</ul>
        )}
      </Panel>
    </>
  );
}
