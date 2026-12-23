import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownRight, PiggyBank, TrendingDown } from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Panel } from "../../components/ui/Panel";
import { StatCard } from "../../components/ui/StatCard";
import {
  listAlternativeSuggestions,
  type AlternativeSuggestion,
  type BillCycle,
} from "../../services/financeService";
import { listTrackedSubscriptions } from "../../services/subscriptionService";
import type { TrackedSubscription } from "../../types";
import { useLanguage } from "../../context/LanguageContext";

const formatCurrency = (amount: number, currency: string, language: "en" | "fr") => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency }).format(amount);
const monthlyFactors: Record<TrackedSubscription["frequency"], number> = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, one_time: 0 };
const cycleFactors: Record<BillCycle, number> = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };

export function SavingsPage() {
  const { language } = useLanguage();
  const fr = language === "fr";
  const text = (english: string, french: string) => fr ? french : english;
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [suggestions, setSuggestions] = useState<AlternativeSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setError("");
      const [subs, alternatives] = await Promise.all([listTrackedSubscriptions(), listAlternativeSuggestions()]);
      setSubscriptions(subs);
      setSuggestions(alternatives);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to calculate savings from your account.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const comparisons = useMemo(() => suggestions.flatMap((item) => {
    const subscription = subscriptions.find((sub) => sub.id === item.subscription_id);
    if (!subscription || item.estimated_amount === null || item.currency !== subscription.currency) return [];
    const currentMonthly = subscription.amount * monthlyFactors[subscription.frequency];
    const alternativeMonthly = item.estimated_amount * cycleFactors[item.billing_cycle];
    return [{
      id: item.id,
      subscription: subscription.name,
      provider: item.provider_name,
      currency: subscription.currency,
      currentMonthly,
      alternativeMonthly,
      saving: currentMonthly - alternativeMonthly,
      sourceChecked: Boolean(item.source_checked_at),
    }];
  }).filter((item) => item.saving > 0), [suggestions, subscriptions]);

  const totals = useMemo(() => {
    const byCurrency = new Map<string, number>();
    for (const item of comparisons) byCurrency.set(item.currency, (byCurrency.get(item.currency) ?? 0) + item.saving);
    return [...byCurrency.entries()];
  }, [comparisons]);
  const monthlyValue = totals.map(([currency, value]) => formatCurrency(value, currency, language)).join(" + ") || "—";
  const yearlyValue = totals.map(([currency, value]) => formatCurrency(value * 12, currency, language)).join(" + ") || "—";

  return (
    <>
      <PageHeader title={text("Savings", "Économies")} description={text("Potential savings calculated from the alternative prices you have saved, compared with your current subscriptions.", "Économies potentielles calculées à partir des prix alternatifs enregistrés, comparés à vos abonnements actuels.")} />
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label={text("Potential per month", "Économies potentielles par mois")} value={loading ? "…" : monthlyValue} tone="positive" />
        <StatCard label={text("Potential per year", "Économies potentielles par an")} value={loading ? "…" : yearlyValue} tone="positive" />
        <StatCard label={text("Cheaper comparisons", "Alternatives moins chères")} value={loading ? "…" : String(comparisons.length)} />
      </div>
      <div className="mb-5 rounded-xl border border-[#e6e6e6] bg-[#f5f5f5] px-4 py-3 text-xs leading-5 text-[#555555]">
        {text("Estimates only: prices are entered by users and may change. Different currencies are not combined. Savings are not counted unless the saved alternative is cheaper at the same currency.", "Estimations uniquement : les prix sont saisis par les utilisateurs et peuvent évoluer. Les devises différentes ne sont pas additionnées. Une économie n’est comptabilisée que si l’alternative enregistrée est moins chère dans la même devise.")}
      </div>
      <Panel title={text("Your savings opportunities", "Vos possibilités d’économies")} description={text("Based on saved alternatives — no demonstration prices.", "Basé sur les alternatives enregistrées — aucun prix fictif.")} flush>
        {loading ? <p className="px-5 py-10 text-sm text-ink-3">{text("Calculating…", "Calcul en cours…")}</p> : comparisons.length === 0 ? (
          <div className="px-5 py-12 text-center"><PiggyBank className="mx-auto size-8 text-ink-3" /><p className="mt-3 text-sm font-medium text-ink">{text("No savings calculated yet", "Aucune économie calculée pour le moment")}</p><p className="mt-1 text-xs text-ink-3">{text("Save a lower-priced alternative on the Alternatives page to see the potential savings here.", "Enregistrez une alternative moins chère sur la page Alternatives pour afficher ici les économies potentielles.")}</p></div>
        ) : (
          <ul className="divide-y divide-line">{comparisons.map((item) => <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
            <span className="inline-grid size-9 place-items-center rounded-xl bg-[#f1f1f1] text-[#444444]"><TrendingDown className="size-4" /></span>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{item.subscription} <span className="font-normal text-ink-3">→ {item.provider}</span></p><p className="mt-0.5 text-xs text-ink-3">{formatCurrency(item.currentMonthly, item.currency, language)} → {formatCurrency(item.alternativeMonthly, item.currency, language)} {text("per month", "par mois")} · {item.sourceChecked ? text("Source marked checked by you", "Source vérifiée par vous") : text("Source not checked", "Source non vérifiée")}</p></div>
            <div className="text-right"><p className="inline-flex items-center gap-1 text-sm font-semibold tabular-nums text-[#444444]"><ArrowDownRight className="size-4" /> {formatCurrency(item.saving, item.currency, language)}</p><p className="text-[11px] text-ink-3">{text("potential / month", "potentiel / mois")}</p></div>
          </li>)}</ul>
        )}
      </Panel>
    </>
  );
}
