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
      setError(cause instanceof Error ? cause.message : text("Unable to load alternatives.", "Impossible de charger les alternatives."));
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
      setMessage(text("Alternative saved. Its price remains user-supplied and is not monitored automatically.", "Alternative enregistrée. Son prix est fourni par vos soins et n’est pas suivi automatiquement."));
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : text("Unable to save this alternative.", "Impossible d’enregistrer cette alternative."));
    } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title={text("Alternatives", "Alternatives")} description={text("Compare lower-cost options against your actual subscriptions. Add a price and its source when you have checked the provider's website.", "Comparez des options moins chères à vos abonnements actuels. Ajoutez un prix et sa source après avoir consulté le site du fournisseur.")}
        action={<button type="button" onClick={() => setOpen((value) => !value)} disabled={!subscriptions.length} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#171717] px-4 text-sm font-semibold text-white disabled:opacity-40"><Plus className="size-4" /> {text("Add alternative", "Ajouter une alternative")}</button>} />
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-xl border border-[#d5d5d5] bg-[#f4f4f4] px-4 py-3 text-sm text-[#333333]">{message}</p>}
      <div className="mb-5 rounded-xl border border-[#e6e6e6] bg-[#f5f5f5] px-4 py-3 text-xs leading-5 text-[#555555]">
        {text("Price transparency: alternatives are entered by you. A link and the “I checked this source” option record your own check; Banana Sub does not independently verify or automatically refresh provider prices yet.", "Transparence des prix : les alternatives sont saisies par vous. Le lien et l’option « J’ai vérifié cette source » enregistrent votre propre vérification ; Banana Sub ne vérifie pas les prix de manière indépendante et ne les actualise pas automatiquement.")}
      </div>
      {open && <Panel title={text("Add a cheaper alternative", "Ajouter une alternative moins chère")} className="mb-6">
        <form onSubmit={(event) => void submit(event)} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-[13px] font-medium text-ink sm:col-span-2 lg:col-span-3">{text("Subscription to compare", "Abonnement à comparer")}
            <select required value={subscriptionId} onChange={(event) => selectSubscription(event.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm">
              {subscriptions.map((sub) => <option key={sub.id} value={sub.id}>{sub.name} · {money(sub.amount, sub.currency, language)}</option>)}
            </select>
          </label>
          <label className="text-[13px] font-medium text-ink">{text("Alternative provider", "Fournisseur alternatif")}<input required value={providerName} onChange={(e) => setProviderName(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" placeholder={text("Provider name", "Nom du fournisseur")} /></label>
          <label className="text-[13px] font-medium text-ink">{text("Price", "Prix")}<input required type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" placeholder={fr ? "0,00" : "0.00"} /></label>
          <label className="text-[13px] font-medium text-ink">{text("Currency", "Devise")}<select value={currency} onChange={(e) => setCurrency(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm"><option>EUR</option><option>USD</option><option>GBP</option><option>CHF</option><option>CAD</option></select></label>
          <label className="text-[13px] font-medium text-ink">{text("Billing cycle", "Fréquence de facturation")}<select value={cycle} onChange={(e) => setCycle(e.target.value as BillCycle)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm"><option value="weekly">{text("Weekly", "Hebdomadaire")}</option><option value="monthly">{text("Monthly", "Mensuel")}</option><option value="quarterly">{text("Quarterly", "Trimestriel")}</option><option value="yearly">{text("Yearly", "Annuel")}</option></select></label>
          <label className="text-[13px] font-medium text-ink">{text("Compatibility (0–100)", "Compatibilité (0–100)")}<input type="number" min="0" max="100" value={score} onChange={(e) => setScore(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
          <label className="text-[13px] font-medium text-ink sm:col-span-2 lg:col-span-3">{text("Official pricing page or provider website", "Page officielle des tarifs ou site du fournisseur")}<input required type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://…" className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
          <label className="flex items-start gap-2 text-xs leading-5 text-ink-2 sm:col-span-2 lg:col-span-3"><input type="checkbox" checked={sourceChecked} onChange={(e) => setSourceChecked(e.target.checked)} className="mt-1 size-4 accent-[#171717]" />{text("I checked this price on the linked website myself. This records my check, not an independent verification by Banana Sub.", "J’ai vérifié ce prix moi-même sur le site lié. Cela enregistre ma vérification, sans constituer une validation indépendante de Banana Sub.")}</label>
          <label className="text-[13px] font-medium text-ink sm:col-span-2 lg:col-span-3">{text("Notes", "Notes")}<textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1.5 w-full rounded-md border border-line-strong bg-white px-3 py-2 text-sm" placeholder={text("Features, restrictions, conditions…", "Fonctionnalités, restrictions, conditions…")} /></label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3"><button disabled={busy} className="h-10 rounded-full bg-[#171717] px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? text("Saving…", "Enregistrement…") : text("Save comparison", "Enregistrer la comparaison")}</button><button type="button" onClick={() => setOpen(false)} className="h-10 rounded-full px-4 text-sm text-ink-2">{text("Cancel", "Annuler")}</button></div>
        </form>
      </Panel>}
      {loading ? <Panel><p className="text-sm text-ink-3">{text("Loading your subscriptions…", "Chargement de vos abonnements…")}</p></Panel> : subscriptions.length === 0 ? <Panel><p className="py-8 text-center text-sm text-ink-3">{text("Add a subscription first to compare alternatives.", "Ajoutez d’abord un abonnement pour comparer les alternatives.")}</p></Panel> : suggestions.length === 0 ? <Panel><div className="py-10 text-center"><Search className="mx-auto size-8 text-ink-3" /><p className="mt-3 text-sm font-medium text-ink">{text("No alternatives saved", "Aucune alternative enregistrée")}</p><p className="mt-1 text-xs text-ink-3">{text("Add a lower-cost option with the source page and its current price.", "Ajoutez une option moins chère avec sa page source et son prix actuel.")}</p><button type="button" onClick={() => setOpen(true)} className="mt-4 h-9 rounded-full bg-[#171717] px-4 text-xs font-semibold text-white">{text("Add your first alternative", "Ajouter votre première alternative")}</button></div></Panel> : (
        <div className="space-y-5">{subscriptions.filter((sub) => grouped[sub.id]?.length).map((sub) => <Panel key={sub.id} title={sub.name} description={text("Current price: ", "Prix actuel : ") + money(sub.amount, sub.currency, language) + " · " + cycleName(sub.frequency as BillCycle)} flush>
          <ul className="divide-y divide-line">{(grouped[sub.id] ?? []).map((item) => {
            const comparable = item.currency === sub.currency;
            const baseMonthly = sub.amount * factors[sub.frequency];
            const alternativeMonthly = (item.estimated_amount ?? 0) * cycleFactors[item.billing_cycle];
            const saving = comparable ? baseMonthly - alternativeMonthly : null;
            return <li key={item.id} className="px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-ink">{item.provider_name}</p><p className="mt-1 text-xs text-ink-3">{item.compatibility_score ?? "—"}% {text("compatibility", "de compatibilité")} · {cycleName(item.billing_cycle)}</p>{item.notes && <p className="mt-2 text-xs text-ink-2">{item.notes}</p>}</div>
                <div className="text-right"><p className="text-sm font-semibold tabular-nums text-ink">{item.estimated_amount === null ? text("Price unavailable", "Prix indisponible") : money(item.estimated_amount, item.currency, language)}</p>{saving === null ? <p className="text-[11px] text-ink-3">{text("Different currency", "Devise différente")}</p> : <p className={"text-[11px] font-medium " + (saving > 0 ? "text-[#444444]" : "text-ink-3")}>{saving > 0 ? text("Save ", "Économisez ") + money(saving, sub.currency, language) + text("/month", "/mois") : text("No monthly saving at this price", "Aucune économie mensuelle à ce prix")}</p>}</div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="inline-flex items-center gap-1.5 text-[11px] text-ink-3">{item.source_checked_at ? <><BadgeCheck className="size-3.5 text-[#444444]" /> {text("Marked checked by you on", "Vérifié par vous le")} {new Date(item.source_checked_at).toLocaleDateString(fr ? "fr-FR" : "en-GB")}</> : text("Source not checked by you", "Source non vérifiée par vous")}</span><a href={item.source_url ?? item.website_url ?? "#"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2 hover:underline">{text("Open source", "Ouvrir la source")} <ExternalLink className="size-3.5" /></a></div>
            </li>;
          })}</ul>
        </Panel>)}</div>
      )}
    </>
  );
}
