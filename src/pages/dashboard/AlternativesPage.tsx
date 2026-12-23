import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { BadgeCheck, ExternalLink, Plus, Search } from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Panel } from "../../components/ui/Panel";
import {
  listAlternativeSuggestions,
  saveAlternativeSuggestion,
  type AlternativeSuggestion,
  type BillCycle,
} from "../../services/financeService";
import { listTrackedSubscriptions } from "../../services/subscriptionService";
import type { TrackedSubscription } from "../../types";
import { useLanguage } from "../../context/LanguageContext";

const factors: Record<TrackedSubscription["frequency"], number> = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, one_time: 0 };
const cycleFactors: Record<BillCycle, number> = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };
const money = (amount: number, currency: string, language: "en" | "fr") => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency }).format(amount);

export function AlternativesPage() {
  const { language } = useLanguage();
  const fr = language === "fr";
  const text = (english: string, french: string) => fr ? french : english;
  const cycleName = (cycle: BillCycle) => text(({ weekly: "Weekly", monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly" } as const)[cycle], ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel" } as const)[cycle]);
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [suggestions, setSuggestions] = useState<AlternativeSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [subscriptionId, setSubscriptionId] = useState("");
  const [providerName, setProviderName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [cycle, setCycle] = useState<BillCycle>("monthly");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [score, setScore] = useState("80");
  const [notes, setNotes] = useState("");
  const [sourceChecked, setSourceChecked] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setError("");
      const [subs, rows] = await Promise.all([listTrackedSubscriptions(), listAlternativeSuggestions()]);
      setSubscriptions(subs);
      setSuggestions(rows);
      if (!subscriptionId && subs[0]) {
        setSubscriptionId(subs[0].id);
        setCurrency(subs[0].currency);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load alternatives.");
    } finally { setLoading(false); }
  }, [subscriptionId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const selected = subscriptions.find((sub) => sub.id === subscriptionId);
  const grouped = useMemo(() => suggestions.reduce<Record<string, AlternativeSuggestion[]>>((acc, item) => {
    (acc[item.subscription_id] ??= []).push(item);
    return acc;
  }, {}), [suggestions]);

  function selectSubscription(value: string) {
    setSubscriptionId(value);
    const sub = subscriptions.find((item) => item.id === value);
    if (sub) setCurrency(sub.currency);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await saveAlternativeSuggestion({
        subscriptionId: selected.id, providerName, estimatedAmount: Number(amount.replace(",", ".")),
        currency, billingCycle: cycle, websiteUrl, compatibilityScore: Number(score),
        notes, sourceChecked,
      });
      setProviderName(""); setAmount(""); setWebsiteUrl(""); setNotes(""); setSourceChecked(false);
      setOpen(false);
      setMessage("Alternative saved. Its price remains user-supplied and is not monitored automatically.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save this alternative.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Alternatives" description="Compare lower-cost options against your actual subscriptions. Add a price and its source when you have checked the provider's website."
        action={<button type="button" onClick={() => setOpen((value) => !value)} disabled={!subscriptions.length} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#171717] px-4 text-sm font-semibold text-white disabled:opacity-40"><Plus className="size-4" /> Add alternative</button>} />
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-xl border border-[#d5d5d5] bg-[#f4f4f4] px-4 py-3 text-sm text-[#333333]">{message}</p>}
      <div className="mb-5 rounded-xl border border-[#e6e6e6] bg-[#f5f5f5] px-4 py-3 text-xs leading-5 text-[#555555]">
        Price transparency: alternatives are entered by you. A link and the “I checked this source” option record your own check; Banana Sub does not independently verify or automatically refresh provider prices yet.
      </div>
      {open && <Panel title="Add a cheaper alternative" className="mb-6">
        <form onSubmit={(event) => void submit(event)} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-[13px] font-medium text-ink sm:col-span-2 lg:col-span-3">Subscription to compare
            <select required value={subscriptionId} onChange={(event) => selectSubscription(event.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm">
              {subscriptions.map((sub) => <option key={sub.id} value={sub.id}>{sub.name} · {money(sub.amount, sub.currency)}</option>)}
            </select>
          </label>
          <label className="text-[13px] font-medium text-ink">Alternative provider<input required value={providerName} onChange={(e) => setProviderName(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" placeholder="Provider name" /></label>
          <label className="text-[13px] font-medium text-ink">Price<input required type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" placeholder="0.00" /></label>
          <label className="text-[13px] font-medium text-ink">Currency<select value={currency} onChange={(e) => setCurrency(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm"><option>EUR</option><option>USD</option><option>GBP</option><option>CHF</option><option>CAD</option></select></label>
          <label className="text-[13px] font-medium text-ink">Billing cycle<select value={cycle} onChange={(e) => setCycle(e.target.value as BillCycle)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm"><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select></label>
          <label className="text-[13px] font-medium text-ink">Compatibility (0–100)<input type="number" min="0" max="100" value={score} onChange={(e) => setScore(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
          <label className="text-[13px] font-medium text-ink sm:col-span-2 lg:col-span-3">Official pricing page or provider website<input required type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://…" className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
          <label className="flex items-start gap-2 text-xs leading-5 text-ink-2 sm:col-span-2 lg:col-span-3"><input type="checkbox" checked={sourceChecked} onChange={(e) => setSourceChecked(e.target.checked)} className="mt-1 size-4 accent-[#171717]" />I checked this price on the linked website myself. This records my check, not an independent verification by Banana Sub.</label>
          <label className="text-[13px] font-medium text-ink sm:col-span-2 lg:col-span-3">Notes<textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1.5 w-full rounded-md border border-line-strong bg-white px-3 py-2 text-sm" placeholder="Features, restrictions, conditions…" /></label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3"><button disabled={busy} className="h-10 rounded-full bg-[#171717] px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save comparison"}</button><button type="button" onClick={() => setOpen(false)} className="h-10 rounded-full px-4 text-sm text-ink-2">Cancel</button></div>
        </form>
      </Panel>}
      {loading ? <Panel><p className="text-sm text-ink-3">Loading your subscriptions…</p></Panel> : subscriptions.length === 0 ? <Panel><p className="py-8 text-center text-sm text-ink-3">Add a subscription first to compare alternatives.</p></Panel> : suggestions.length === 0 ? <Panel><div className="py-10 text-center"><Search className="mx-auto size-8 text-ink-3" /><p className="mt-3 text-sm font-medium text-ink">No alternatives saved</p><p className="mt-1 text-xs text-ink-3">Add a lower-cost option with the source page and its current price.</p><button type="button" onClick={() => setOpen(true)} className="mt-4 h-9 rounded-full bg-[#171717] px-4 text-xs font-semibold text-white">Add your first alternative</button></div></Panel> : (
        <div className="space-y-5">{subscriptions.filter((sub) => grouped[sub.id]?.length).map((sub) => <Panel key={sub.id} title={sub.name} description={"Current price: " + money(sub.amount, sub.currency) + " · " + sub.frequency} flush>
          <ul className="divide-y divide-line">{(grouped[sub.id] ?? []).map((item) => {
            const comparable = item.currency === sub.currency;
            const baseMonthly = sub.amount * factors[sub.frequency];
            const alternativeMonthly = (item.estimated_amount ?? 0) * cycleFactors[item.billing_cycle];
            const saving = comparable ? baseMonthly - alternativeMonthly : null;
            return <li key={item.id} className="px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-ink">{item.provider_name}</p><p className="mt-1 text-xs text-ink-3">{item.compatibility_score ?? "—"}% compatibility · {item.billing_cycle}</p>{item.notes && <p className="mt-2 text-xs text-ink-2">{item.notes}</p>}</div>
                <div className="text-right"><p className="text-sm font-semibold tabular-nums text-ink">{item.estimated_amount === null ? "Price unavailable" : money(item.estimated_amount, item.currency)}</p>{saving === null ? <p className="text-[11px] text-ink-3">Different currency</p> : <p className={"text-[11px] font-medium " + (saving > 0 ? "text-[#444444]" : "text-ink-3")}>{saving > 0 ? "Save " + money(saving, sub.currency) + "/month" : "No monthly saving at this price"}</p>}</div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="inline-flex items-center gap-1.5 text-[11px] text-ink-3">{item.source_checked_at ? <><BadgeCheck className="size-3.5 text-[#444444]" /> Marked checked by you on {new Date(item.source_checked_at).toLocaleDateString("en-GB")}</> : "Source not checked by you"}</span><a href={item.source_url ?? item.website_url ?? "#"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2 hover:underline">Open source <ExternalLink className="size-3.5" /></a></div>
            </li>;
          })}</ul>
        </Panel>)}</div>
      )}
    </>
  );
}
