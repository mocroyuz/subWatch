import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { ConfirmPlanChange } from "../components/pricing/ConfirmPlanChange";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { BASE_PRICE_CENTS, featureOptions, type CustomFeatureKey } from "../data/customPlan";
import { BILLING_FUNCTION, LIVE_PAYMENTS } from "../lib/pro";
import { supabase } from "../lib/supabase";
import { readRecordedPlan, type PlanDetails } from "../services/planService";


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


const customStyles = "\n.custom-page{min-height:100dvh;background:#151515;color:#e8e8e8;padding:34px 24px 64px;font-family:Inter,ui-sans-serif,system-ui,sans-serif}\n.custom-shell{width:100%;max-width:1120px;margin:0 auto}\n.custom-back{display:inline-flex;align-items:center;gap:9px;padding:10px 15px;border-radius:11px;color:#b8b8b8;background:#181818;box-shadow:5px 5px 10px #0e0e0e,-5px -5px 10px #202020;transition:box-shadow .25s ease,color .25s ease}\n.custom-back:hover{color:#fff;box-shadow:inset 3px 3px 6px #0e0e0e,inset -3px -3px 6px #202020}\n.custom-heading{max-width:700px;margin:64px 0 38px;text-align:left}\n.custom-eyebrow{display:block;color:#888;font-size:10px;font-weight:650;letter-spacing:.18em;text-transform:uppercase}\n.custom-title{margin:13px 0 12px;font-size:clamp(38px,5.2vw,58px);font-weight:620;letter-spacing:-.065em;line-height:1.04;color:#f2f2f2}\n.custom-intro{max-width:560px;color:#9a9a9a;font-size:14px;line-height:1.8}\n.custom-starting{margin-top:14px;color:#d0d0d0;font-size:12px;font-weight:550}\n.custom-layout{display:grid;grid-template-columns:minmax(0,1fr) 340px;align-items:start;gap:24px}\n.custom-column{display:grid;gap:19px;min-width:0}\n.custom-panel{padding:25px;border:1px solid #202020;border-radius:19px;background:#191919;box-shadow:9px 9px 18px #0d0d0d,-9px -9px 18px #222}\n.custom-panel-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:15px;margin-bottom:19px}\n.custom-muted-label{color:#858585;font-size:10px;font-weight:650;letter-spacing:.15em;text-transform:uppercase}\n.custom-section-title{margin-top:8px;color:#ededed;font-size:20px;font-weight:600;letter-spacing:-.035em}\n.custom-included-tag{padding:6px 10px;border-radius:8px;color:#aaa;font-size:10px;background:#191919;box-shadow:inset 3px 3px 6px #0f0f0f,inset -3px -3px 6px #222}\n.custom-included-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}\n.custom-included-item{display:flex;align-items:center;gap:11px;min-height:54px;padding:10px 12px;border-radius:12px;background:#191919;box-shadow:inset 2px 2px 5px #111,inset -2px -2px 5px #212121}\n.custom-included-check{display:grid;place-items:center;flex:none;width:25px;height:25px;border-radius:8px;color:#f7d11e;background:#191919;box-shadow:3px 3px 6px #101010,-3px -3px 6px #222}\n.custom-included-copy{color:#c4c4c4;font-size:12px;line-height:1.45}\n.custom-note{margin-top:15px;color:#777;font-size:11px;line-height:1.65}\n.custom-options-heading{margin-bottom:20px}\n.custom-feature-list{display:grid;gap:10px}\n.custom-feature{display:flex;width:100%;align-items:center;gap:13px;padding:13px 14px;text-align:left;border:1px solid #202020;border-radius:13px;background:#191919;box-shadow:4px 4px 9px #0f0f0f,-4px -4px 9px #212121;transition:box-shadow .2s ease,border-color .2s ease,background .2s ease;cursor:pointer}\n.custom-feature:hover{border-color:#303030;background:#1b1b1b}\n.custom-feature-selected{border-color:rgba(247,209,30,.45);background:#171717;box-shadow:inset 4px 4px 8px #101010,inset -4px -4px 8px #202020}\n.custom-feature-dot{display:grid;place-items:center;flex:none;width:24px;height:24px;border:1px solid #393939;border-radius:7px;color:#777;background:#191919;box-shadow:inset 2px 2px 4px #111,inset -2px -2px 4px #222}\n.custom-feature-dot-selected{border-color:#f7d11e;background:#f7d11e;color:#171717;box-shadow:none}\n.custom-feature-label{min-width:0;flex:1}\n.custom-feature-name{display:block;color:#d7d7d7;font-size:13px;font-weight:550;line-height:1.45}\n.custom-feature-source{display:block;margin-top:4px;color:#737373;font-size:9px;font-weight:600;letter-spacing:.09em;text-transform:uppercase}\n.custom-feature-price{display:block;color:#e1e1e1;font-size:13px;font-weight:620;font-variant-numeric:tabular-nums}\n.custom-feature-period{display:block;margin-top:3px;color:#767676;font-size:10px;text-align:right}\n.custom-summary{position:sticky;top:24px;min-width:0;padding:24px;border:1px solid #252525;border-radius:19px;background:#191919;box-shadow:9px 9px 18px #0d0d0d,-9px -9px 18px #222}\n.custom-summary-label{color:#858585;font-size:10px;font-weight:650;letter-spacing:.15em;text-transform:uppercase}\n.custom-summary-title{margin-top:8px;color:#ededed;font-size:22px;font-weight:600;letter-spacing:-.035em}\n.custom-summary-breakdown{margin-top:21px;padding:16px 0;border-top:1px solid #292929;border-bottom:1px solid #292929;box-shadow:inset 0 6px 8px -9px #000,inset 0 -6px 8px -9px #000}\n.custom-summary-row{display:flex;align-items:center;justify-content:space-between;gap:12px;color:#aaa;font-size:12px}\n.custom-summary-row strong{color:#e2e2e2;font-weight:600;font-variant-numeric:tabular-nums}\n.custom-summary-feature{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-top:13px;color:#969696;font-size:11px;line-height:1.5}\n.custom-summary-feature strong{flex:none;color:#cfcfcf;font-weight:550;font-variant-numeric:tabular-nums}\n.custom-empty{margin-top:12px;color:#707070;font-size:11px;line-height:1.6}\n.custom-total{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:20px}\n.custom-total-label{color:#a7a7a7;font-size:12px}\n.custom-total-caption{margin-top:4px;color:#777;font-size:10px}\n.custom-total-price{color:#f0f0f0;font-size:34px;font-weight:620;letter-spacing:-.06em;font-variant-numeric:tabular-nums}\n.custom-cta{display:flex;width:100%;min-height:49px;align-items:center;justify-content:center;gap:9px;margin-top:21px;padding:12px 17px;border:1px solid #f7d11e;border-radius:12px;background:#f7d11e;color:#151515;font-size:13px;font-weight:650;box-shadow:4px 4px 9px #0e0e0e,-4px -4px 9px #242424;transition:transform .2s ease,box-shadow .2s ease,background .2s ease;cursor:pointer}\n.custom-cta:hover{background:#ffe15a;box-shadow:2px 2px 5px #0e0e0e,-2px -2px 5px #242424}\n.custom-cta:active{transform:translateY(1px);box-shadow:inset 3px 3px 6px #c9a400,inset -3px -3px 6px #ffe989}\n.custom-cta:disabled{opacity:.6;cursor:not-allowed}\n.custom-error{margin-top:14px;padding:11px 12px;border:1px solid #563333;border-radius:9px;background:#261919;color:#e5b7b7;font-size:11px;line-height:1.55}\n.custom-disclaimer{margin-top:15px;color:#747474;font-size:10px;line-height:1.6;text-align:center}\n@media(max-width:850px){.custom-layout{grid-template-columns:minmax(0,1fr) 300px;gap:16px}.custom-panel,.custom-summary{padding:20px}}\n@media(max-width:700px){.custom-page{padding:22px 16px 44px}.custom-heading{margin:48px 0 28px}.custom-layout{grid-template-columns:1fr}.custom-summary{position:static;order:-1}.custom-included-list{grid-template-columns:1fr}.custom-panel{padding:18px}.custom-summary{padding:19px}.custom-total-price{font-size:30px}}\n@media(max-width:1023px){.custom-back{min-height:44px}.custom-eyebrow,.custom-muted-label,.custom-summary-label{font-size:11.5px;letter-spacing:.12em;color:#9a9a9a}.custom-included-tag,.custom-feature-period,.custom-total-caption,.custom-disclaimer{font-size:12px;color:#969696}.custom-feature-source{font-size:11px;letter-spacing:.05em;color:#969696}.custom-intro{font-size:15.5px;line-height:1.65}.custom-starting,.custom-included-copy,.custom-summary-row,.custom-total-label{font-size:14px}.custom-note,.custom-empty,.custom-summary-feature,.custom-error{font-size:13px;color:#969696}.custom-error{color:#e5b7b7}.custom-feature{min-height:56px}.custom-feature-name,.custom-feature-price{font-size:14.5px}.custom-cta{font-size:15px}}\n@media(prefers-reduced-motion:reduce){.custom-back,.custom-feature,.custom-cta{transition:none}}\n";

export function CustomPlanPage() {
  const { language } = useLanguage();
  const isFr = language === "fr";
  const [selectedFeatures, setSelectedFeatures] = useState<CustomFeatureKey[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { user } = useAuth();
  const userId = user?.id;
  /** undefined while it loads: a subscriber changes plan, everyone else pays for a first one. */
  const [paid, setPaid] = useState<PlanDetails | null>();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void readRecordedPlan(userId).catch(() => null).then((plan) => {
      if (!active) return;
      setPaid(plan);
      if (plan?.plan === "custom") setSelectedFeatures(plan.customFeatureKeys.filter((key) => featureOptions.some((option) => option.key === key)));
    });
    return () => { active = false; };
  }, [userId]);

  const unchanged = paid?.plan === "custom" && paid.customFeatureKeys.length === selectedFeatures.length && paid.customFeatureKeys.every((key) => selectedFeatures.includes(key));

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
      const { data, error: invokeError } = await supabase.functions.invoke(BILLING_FUNCTION, {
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
    isFr ? "Jusqu’à 5 abonnements" : "Up to 5 subscriptions",
    isFr ? "Totaux mensuels et annuels" : "Monthly and yearly totals",
    isFr ? "Calendrier des renouvellements" : "Renewal calendar",
    isFr ? "Alertes de renouvellement dans l’application" : "In-app renewal alerts",
  ];

  return (
    <main className="custom-page">
      <style>{customStyles}</style>
      <div className="custom-shell">
        <Link
          to="/pricing"
          className="custom-back"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          {isFr ? "Retour aux offres" : "Back to plans"}
        </Link>

        <header className="custom-heading">
          <span className="custom-eyebrow">
            {isFr ? "Offre personnalisée" : "Custom plan"}
          </span>
          <h1 className="custom-title">
            {isFr ? "Compose ton offre." : "Build your own plan."}
          </h1>
          <p className="custom-intro">
            {isFr
              ? "Garde uniquement les fonctionnalités dont tu as besoin. Le prix évolue à chaque ajout ou retrait."
              : "Keep only the features you need. Your monthly price changes whenever you add or remove an option."}
          </p>
          <p className="custom-starting">
            {isFr ? "À partir de 6,99 € par mois" : "Starting at €6.99 per month"}
          </p>
        </header>

        <div className="custom-layout">
          <div className="custom-column">
            <section className="custom-panel">
              <div className="custom-panel-heading">
                <div>
                  <p className="custom-muted-label">
                    {isFr ? "Inclus dans la base" : "Included in the base plan"}
                  </p>
                  <h2 className="custom-section-title">
                    {isFr ? "Les essentiels" : "The essentials"}
                  </h2>
                </div>
                <span className="custom-included-tag">
                  {isFr ? "Inclus" : "Included"}
                </span>
              </div>

              <div className="custom-included-list">
                {includedFeatures.map((feature) => (
                  <div key={feature} className="custom-included-item">
                    <span className="custom-included-check">
                      <Check size={14} aria-hidden="true" />
                    </span>
                    <span className="custom-included-copy">{feature}</span>
                  </div>
                ))}
              </div>
              <p className="custom-note">
                {isFr
                  ? "La base inclut les fonctionnalités essentielles de l’application."
                  : "The base includes the essential features of the app."}
              </p>
            </section>

            <section className="custom-panel">
              <div className="custom-options-heading">
                <p className="custom-muted-label">
                  {isFr ? "Options disponibles" : "Available options"}
                </p>
                <h2 className="custom-section-title">
                  {isFr ? "Ajoute ce qui t’est utile" : "Add what you need"}
                </h2>
                <p className="custom-note">
                  {isFr ? "Chaque option est facturée en supplément par mois." : "Each selected option adds a monthly amount."}
                </p>
              </div>

              <div className="custom-feature-list">
                {featureOptions.map((feature) => {
                  const selected = selectedFeatures.includes(feature.key);
                  return (
                    <button
                      key={feature.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleFeature(feature.key)}
                      className={"custom-feature" + (selected ? " custom-feature-selected" : "")}
                    >
                      <span className={"custom-feature-dot" + (selected ? " custom-feature-dot-selected" : "")}>
                        {selected ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
                      </span>
                      <span className="custom-feature-label">
                        <span className="custom-feature-name">{isFr ? feature.name.fr : feature.name.en}</span>
                        <span className="custom-feature-source">
                          {isFr ? "Fonctionnalité actuelle " + feature.source : "Existing " + feature.source + " feature"}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="custom-feature-price">
                          +{formatPrice(feature.priceCents)}
                        </span>
                        <span className="custom-feature-period">{isFr ? "/ mois" : "/ month"}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="">
            <div className="custom-summary">
              <p className="custom-summary-label">
                {isFr ? "Récapitulatif" : "Your plan"}
              </p>
              <h2 className="custom-summary-title">Custom</h2>

              <div className="custom-summary-breakdown">
                <div className="custom-summary-row">
                  <span className="text-white/60">{isFr ? "Base mensuelle" : "Base price"}</span>
                  <span className="font-medium tabular-nums">{formatPrice(BASE_PRICE_CENTS)}</span>
                </div>
                {selectedOptions.length > 0 ? (
                  <div className="">
                    {selectedOptions.map((feature) => (
                      <div key={feature.key} className="custom-summary-feature">
                        <span className="">{isFr ? feature.name.fr : feature.name.en}</span>
                        <span className="shrink-0 tabular-nums text-white/75">+{formatPrice(feature.priceCents)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="custom-empty">
                    {isFr ? "Aucune option supplémentaire sélectionnée." : "No additional options selected."}
                  </p>
                )}
              </div>

              <div className="custom-total">
                <div>
                  <p className="custom-total-label">{isFr ? "Total mensuel" : "Monthly total"}</p>
                  <p className="custom-total-caption">{isFr ? "Facturé chaque mois" : "Billed monthly"}</p>
                </div>
                <p className="custom-total-price">{formatPrice(totalCents)}</p>
              </div>

              <button
                type="button"
                onClick={() => { if (paid) setConfirming(true); else void continueToStripe(); }}
                disabled={busy || paid === undefined || unchanged}
                className="custom-cta"
              >
                {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : null}
                <span>{busy ? (isFr ? "Ouverture de Stripe…" : "Opening Stripe…") : unchanged ? (isFr ? "Ton offre actuelle" : "Your current plan") : paid ? (isFr ? "Passer à cette offre" : "Switch to this plan") : (isFr ? "Continuer vers Stripe" : "Continue to Stripe")}</span>
                {!busy && !unchanged ? <ArrowRight size={16} aria-hidden="true" /> : null}
              </button>

              {confirming && <ConfirmPlanChange plan="custom" options={selectedFeatures} priceCents={totalCents} language={language} onClose={() => setConfirming(false)} />}
              {error && (
                <p role="alert" className="custom-error">
                  {error}
                </p>
              )}

              {!LIVE_PAYMENTS && (
                <p className="custom-disclaimer">
                  {isFr
                    ? "Stripe Sandbox est activé : aucun paiement réel ne sera prélevé."
                    : "Stripe Sandbox is enabled: no real payment will be collected."}
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
