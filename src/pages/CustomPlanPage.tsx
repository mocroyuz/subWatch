import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { supabase } from "../lib/supabase";

type CustomFeatureKey =
  | "cheaper_alternatives"
  | "savings_recommendations"
  | "spending_analytics"
  | "verified_cancellation"
  | "cost_per_use_rotation"
  | "cost_splitting_report"
  | "unlimited_subscriptions"
  | "shared_household_workspace"
  | "priority_support";

const BASE_PRICE_CENTS = 699;

const featureOptions: {
  key: CustomFeatureKey;
  priceCents: number;
  name: { en: string; fr: string };
  source: "Pro" | "Premium";
}[] = [
  { key: "cheaper_alternatives", priceCents: 30, name: { en: "Cheaper alternatives", fr: "Alternatives moins chères" }, source: "Pro" },
  { key: "savings_recommendations", priceCents: 30, name: { en: "Savings recommendations", fr: "Recommandations d’économies" }, source: "Pro" },
  { key: "spending_analytics", priceCents: 50, name: { en: "Spending analytics", fr: "Analyses des dépenses" }, source: "Pro" },
  { key: "verified_cancellation", priceCents: 75, name: { en: "Verified cancellation with claim file", fr: "Résiliation vérifiée avec dossier de preuve" }, source: "Pro" },
  { key: "cost_per_use_rotation", priceCents: 50, name: { en: "Cost per use and rotation planner", fr: "Coût par utilisation et planificateur de rotation" }, source: "Pro" },
  { key: "cost_splitting_report", priceCents: 50, name: { en: "Cost splitting and savings report", fr: "Répartition des coûts et rapport d’économies" }, source: "Pro" },
  { key: "unlimited_subscriptions", priceCents: 100, name: { en: "Unlimited subscriptions", fr: "Abonnements illimités" }, source: "Premium" },
  { key: "shared_household_workspace", priceCents: 75, name: { en: "Shared household workspace", fr: "Espace partagé pour le foyer" }, source: "Premium" },
  { key: "priority_support", priceCents: 40, name: { en: "Priority support", fr: "Assistance prioritaire" }, source: "Premium" },
];

async function getFunctionErrorMessage(cause: unknown) {
  const fallback = cause instanceof Error ? cause.message : "Stripe checkout failed.";
  const context = (cause as { context?: unknown } | null)?.context;
  if (context instanceof Response) {
    const payload = await context.clone().json().catch(() => null) as
      | { error?: unknown; message?: unknown }
      | null;
    if (typeof payload?.error === "string") return payload.error;
    if (typeof payload?.message === "string") return payload.message;
  }
  return fallback;
}

export function CustomPlanPage() {
  const { language } = useLanguage();
  const isFr = language === "fr";
  const [selectedFeatures, setSelectedFeatures] = useState<CustomFeatureKey[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selectedOptions = useMemo(
    () => featureOptions.filter((feature) => selectedFeatures.includes(feature.key)),
    [selectedFeatures],
  );
  const totalCents = useMemo(
    () => BASE_PRICE_CENTS + selectedOptions.reduce((sum, feature) => sum + feature.priceCents, 0),
    [selectedOptions],
  );
  const formatPrice = (cents: number) =>
    new Intl.NumberFormat(isFr ? "fr-FR" : "en-GB", {
      style: "currency",
      currency: "EUR",
    }).format(cents / 100);

  function toggleFeature(key: CustomFeatureKey) {
    setSelectedFeatures((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }

  async function continueToStripe() {
    setBusy(true);
    setError("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("billing-test", {
        body: {
          action: "checkout",
          planKey: "custom",
          customFeatureKeys: selectedFeatures,
          requestId: crypto.randomUUID(),
        },
      });
      if (invokeError) throw new Error(await getFunctionErrorMessage(invokeError));
      if (data?.error) throw new Error(data.error);
      if (!data?.url) throw new Error("Stripe did not return a Checkout link.");
      window.location.assign(data.url);
    } catch (cause) {
      setError(await getFunctionErrorMessage(cause));
      setBusy(false);
    }
  }

  const includedFeatures = [
    selectedFeatures.includes("unlimited_subscriptions")
      ? (isFr ? "Abonnements illimités" : "Unlimited subscriptions")
      : (isFr ? "Jusqu’à 5 abonnements" : "Up to 5 subscriptions"),
    isFr ? "Totaux mensuels et annuels" : "Monthly and yearly totals",
    isFr ? "Calendrier des renouvellements" : "Renewal calendar",
    isFr ? "Alertes de renouvellement dans l’application" : "In-app renewal alerts",
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#060606] px-4 py-8 text-white sm:px-6 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.07),transparent_68%)]" />
      <div className="relative z-10 mx-auto max-w-6xl">
        <Link
          to="/pricing"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm text-white/70 transition-colors duration-300 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          {isFr ? "Retour aux offres" : "Back to plans"}
        </Link>

        <header className="mx-auto mb-9 mt-10 max-w-2xl text-center sm:mb-12">
          <span className="inline-flex rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
            {isFr ? "Offre personnalisée" : "Custom plan"}
          </span>
          <h1 className="mt-5 text-4xl font-semibold tracking-[-0.055em] sm:text-6xl">
            {isFr ? "Compose ton offre." : "Build your own plan."}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/55 sm:text-base">
            {isFr
              ? "Garde uniquement les fonctionnalités dont tu as besoin. Le prix évolue à chaque ajout ou retrait."
              : "Keep only the features you need. Your monthly price changes whenever you add or remove an option."}
          </p>
          <p className="mt-3 text-xs font-medium text-white/45">
            {isFr ? "À partir de 6,99 € par mois" : "Starting at €6.99 per month"}
          </p>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="space-y-6">
            <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-7">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/40">
                    {isFr ? "Inclus dans la base" : "Included in the base plan"}
                  </p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight">
                    {isFr ? "Les essentiels" : "The essentials"}
                  </h2>
                </div>
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/55">
                  {isFr ? "Inclus" : "Included"}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {includedFeatures.map((feature) => (
                  <div key={feature} className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-black/20 px-4 py-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 text-white/75">
                      <Check size={14} aria-hidden="true" />
                    </span>
                    <span className="text-sm text-white/75">{feature}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-white/35">
                {isFr
                  ? "La base inclut les fonctionnalités essentielles de l’offre Free actuelle."
                  : "The base includes the essential features already listed in the current Free plan."}
              </p>
            </section>

            <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-7">
              <div className="mb-6">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/40">
                  {isFr ? "Options disponibles" : "Available options"}
                </p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight">
                  {isFr ? "Ajoute ce qui t’est utile" : "Add what you need"}
                </h2>
                <p className="mt-2 text-sm text-white/45">
                  {isFr ? "Chaque option est facturée en supplément par mois." : "Each selected option adds a monthly amount."}
                </p>
              </div>

              <div className="space-y-2.5">
                {featureOptions.map((feature) => {
                  const selected = selectedFeatures.includes(feature.key);
                  return (
                    <button
                      key={feature.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleFeature(feature.key)}
                      className={
                        "group flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors duration-300 " +
                        (selected
                          ? "border-white/35 bg-white/[0.09]"
                          : "border-white/[0.08] bg-black/20 hover:border-white/20 hover:bg-white/[0.045]")
                      }
                    >
                      <span className={
                        "grid size-7 shrink-0 place-items-center rounded-full border transition-colors duration-300 " +
                        (selected ? "border-white bg-white text-black" : "border-white/20 bg-white/[0.03] text-white/40")
                      }>
                        {selected ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-white/85">{isFr ? feature.name.fr : feature.name.en}</span>
                        <span className="mt-1 block text-[10px] uppercase tracking-[0.12em] text-white/35">
                          {isFr ? "Fonctionnalité actuelle " + feature.source : "Existing " + feature.source + " feature"}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-semibold tabular-nums text-white">
                          +{formatPrice(feature.priceCents)}
                        </span>
                        <span className="text-[10px] text-white/35">{isFr ? "/ mois" : "/ month"}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-8">
            <div className="rounded-3xl border border-white/15 bg-[linear-gradient(150deg,rgba(255,255,255,0.09),rgba(255,255,255,0.025)_52%,rgba(255,255,255,0.055))] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.32)] backdrop-blur-2xl sm:p-6">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/45">
                {isFr ? "Récapitulatif" : "Your plan"}
              </p>
              <h2 className="mt-2 text-xl font-semibold">Custom</h2>

              <div className="mt-6 border-y border-white/10 py-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-white/60">{isFr ? "Base mensuelle" : "Base price"}</span>
                  <span className="font-medium tabular-nums">{formatPrice(BASE_PRICE_CENTS)}</span>
                </div>
                {selectedOptions.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    {selectedOptions.map((feature) => (
                      <div key={feature.key} className="flex items-start justify-between gap-3 text-xs">
                        <span className="max-w-[210px] leading-5 text-white/55">{isFr ? feature.name.fr : feature.name.en}</span>
                        <span className="shrink-0 tabular-nums text-white/75">+{formatPrice(feature.priceCents)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-white/35">
                    {isFr ? "Aucune option supplémentaire sélectionnée." : "No additional options selected."}
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-white/45">{isFr ? "Total mensuel" : "Monthly total"}</p>
                  <p className="mt-1 text-[11px] text-white/30">{isFr ? "Facturé chaque mois" : "Billed monthly"}</p>
                </div>
                <p className="text-3xl font-semibold tracking-[-0.05em] tabular-nums">{formatPrice(totalCents)}</p>
              </div>

              <button
                type="button"
                onClick={() => void continueToStripe()}
                disabled={busy}
                className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black transition-colors duration-300 hover:bg-white/85 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : null}
                <span>{busy ? (isFr ? "Ouverture de Stripe…" : "Opening Stripe…") : (isFr ? "Continuer vers Stripe" : "Continue to Stripe")}</span>
                {!busy ? <ArrowRight size={16} aria-hidden="true" /> : null}
              </button>

              {error && (
                <p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 px-3 py-2.5 text-xs leading-5 text-red-200">
                  {error}
                </p>
              )}

              <p className="mt-4 text-center text-[10px] leading-5 text-white/35">
                {isFr
                  ? "Stripe Sandbox est activé : aucun paiement réel ne sera prélevé."
                  : "Stripe Sandbox is enabled: no real payment will be collected."}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
