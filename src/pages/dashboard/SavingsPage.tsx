import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { SubscriptionLogo } from "../../components/dashboard/subscriptionLogos";
import { PageHeader } from "../../components/ui/PageHeader";
import { Panel } from "../../components/ui/Panel";
import { StatCard } from "../../components/ui/StatCard";
import {
  listAlternativeSuggestions,
  type AlternativeSuggestion,
} from "../../services/financeService";
import { bestSavings, PRICES_CHECKED_ON } from "../../lib/alternatives";
import { listTrackedSubscriptions } from "../../services/subscriptionService";
import type { TrackedSubscription } from "../../types";
import { useLanguage } from "../../context/LanguageContext";

const formatCurrency = (amount: number, currency: string, language: "en" | "fr") => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency }).format(amount);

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

  const comparisons = useMemo(() => bestSavings(subscriptions, suggestions, language), [subscriptions, suggestions, language]);

  const totals = useMemo(() => {
    const byCurrency = new Map<string, number>();
    for (const item of comparisons) byCurrency.set(item.currency, (byCurrency.get(item.currency) ?? 0) + item.saving);
    return [...byCurrency.entries()];
  }, [comparisons]);
  const monthlyValue = totals.map(([currency, value]) => formatCurrency(value, currency, language)).join(" + ") || "—";
  const yearlyValue = totals.map(([currency, value]) => formatCurrency(value * 12, currency, language)).join(" + ") || "—";

  const checkedOn = new Date(`${PRICES_CHECKED_ON}T12:00:00`).toLocaleDateString(fr ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <PageHeader title={text("Savings", "Économies")} description={text("What you could save by moving each subscription to its cheapest alternative.", "Ce que vous pourriez économiser en passant chaque abonnement à son alternative la moins chère.")} />
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <StatCard label={text("Possible savings per month", "Économies possibles par mois")} value={loading ? "…" : monthlyValue} tone="positive" />
        <StatCard label={text("Possible savings per year", "Économies possibles par an")} value={loading ? "…" : yearlyValue} tone="positive" />
      </div>
      <Panel title={text("Best option for each subscription", "Meilleure option par abonnement")} flush>
        {loading ? <p className="px-5 py-10 text-sm text-ink-3">{text("Calculating…", "Calcul en cours…")}</p> : comparisons.length === 0 ? (
          <p className="px-5 py-10 text-sm text-ink-2 sm:px-6">{subscriptions.length
            ? text("No cheaper offer found for your current subscriptions.", "Aucune offre moins chère trouvée pour vos abonnements actuels.")
            : text("Add a subscription to see what you could save.", "Ajoutez un abonnement pour voir ce que vous pourriez économiser.")}</p>
        ) : (
          <ul className="divide-y divide-line">{comparisons.map((item) => <li key={item.id} className="flex items-center gap-3 px-5 py-4 sm:px-6">
            <SubscriptionLogo name={item.subscription} className="h-10 w-10 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{item.subscription} <span className="font-normal text-ink-3">{formatCurrency(item.currentMonthly, item.currency, language)} {text("a month", "par mois")}</span></p>
              <p className="mt-0.5 text-xs text-ink-2">
                {text("Switch to", "Passer à")}{" "}
                {item.url ? <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-ink underline underline-offset-2">{item.provider}<ExternalLink className="size-3" aria-hidden="true" /></a> : <span className="font-medium text-ink">{item.provider}</span>}
              </p>
              <p className="mt-0.5 text-xs text-ink-3">{item.addedByUser ? text("Price you entered", "Prix saisi par vous") : item.note}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-sm font-semibold tabular-nums text-ink">{formatCurrency(item.saving * 12, item.currency, language)}</p>
              <p className="text-[11px] text-ink-3">{text("saved a year", "d’économie par an")}</p>
            </div>
          </li>)}</ul>
        )}
      </Panel>
      {comparisons.length > 0 && <p className="mt-3 text-xs leading-5 text-ink-3">{text(`Estimates based on public prices in France collected on ${checkedOn} and on prices you entered. Check the provider’s site before switching.`, `Estimations fondées sur les prix publics en France relevés le ${checkedOn} et sur les prix que vous avez saisis. Vérifiez sur le site du fournisseur avant de changer.`)}</p>}
    </>
  );
}
