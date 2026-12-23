import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import VitraPricing, { type VitraPlan } from "../components/VitraPricing";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { plans, plansFr } from "../data/mock";
import { PAYMENTS_ENABLED } from "../lib/pro";
import { supabase } from "../lib/supabase";

type PendingSubscription = {
  name: string;
  amount: number;
  currency: string;
  note: string;
  frequency: string;
  lastPaymentDate?: string | null;
  createdAt?: string;
};

function readPendingSubscription(userId?: string): PendingSubscription | null {
  if (!userId || typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem("subwatch.pending-subscription:" + userId);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PendingSubscription>;
    if (
      typeof value.name !== "string" ||
      typeof value.amount !== "number" ||
      typeof value.currency !== "string" ||
      typeof value.frequency !== "string"
    ) return null;
    return value as PendingSubscription;
  } catch {
    return null;
  }
}

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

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

function getBillingErrorMessage(cause: unknown) {
  const message = cause instanceof Error ? cause.message : "Unable to start checkout.";
  if (/No such price/i.test(message)) {
    return "Stripe Sandbox ne trouve pas ce tarif dans le compte configuré. Dans Supabase, remplace STRIPE_SECRET_KEY par la clé secrète Sandbox du compte « environnement de test SubWatch » (acct_1UpbXx2OkPSJs9Iw), puis réessaie. Le tarif Premium existe bien dans ce compte.";
  }
  if (/Stripe is not configured.*STRIPE_SECRET_KEY/i.test(message)) {
    return "Stripe Sandbox n'est pas configuré. Ajoute STRIPE_SECRET_KEY et STRIPE_WEBHOOK_SECRET dans les secrets Supabase.";
  }
  return message;
}

const pageStyles = `
.sw-rise { animation: sw-rise .85s cubic-bezier(.22,.61,.36,1) var(--d, 0ms) both; }
.sw-line { display: block; overflow: hidden; padding: 0 .1em .08em; }
.sw-line > span { display: block; animation: sw-line .9s cubic-bezier(.22,.61,.36,1) var(--d, 0ms) both; }
.sw-line > span.sw-shine { color: rgba(255,255,255,.9); }
.sw-shake { animation: none; }
.sw-link { border-radius: 999px; transition: color .25s ease; }
@keyframes sw-rise { from { opacity: 0; transform: translateY(8px); } }
@keyframes sw-line { from { opacity: 0; transform: translateY(10px); } }
@media (prefers-reduced-motion: reduce) {
  .sw-rise, .sw-line > span, .sw-shine { animation: none; }
  .sw-link { transition: none; }
}
`;

const STATUS_FR: Record<string, string> = {
  active: "actif", trialing: "en période d’essai", past_due: "en retard de paiement", unpaid: "impayé", paused: "en pause",
};

type BillingSubscription = {
  plan_key: "pro" | "premium" | "custom";
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
};

export function PricingPage() {
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const fr = language === "fr";
  const text = (english: string, french: string) => (fr ? french : english);
  const navigate = useNavigate();
  const location = useLocation();
  const testMode = true;
  const [pending, setPending] = useState<PendingSubscription | null>(() => readPendingSubscription(user?.id));
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingMessage, setBillingMessage] = useState("");
  const [currentSubscription, setCurrentSubscription] = useState<BillingSubscription | null>(null);

  useEffect(() => {
    setPending(readPendingSubscription(user?.id));
    let active = true;
    if (!user?.id) {
      setCurrentSubscription(null);
      return () => { active = false; };
    }
    const billingClient = supabase as any;
    void billingClient
      .from(testMode ? "billing_test_subscriptions" : "billing_subscriptions")
      .select("plan_key,status,cancel_at_period_end,current_period_end")
      .eq("user_id", user.id)
      .in("status", ["active", "trialing", "past_due", "unpaid", "paused"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data, error: queryError }: { data: BillingSubscription | null; error: { message: string } | null }) => {
        if (!active) return;
        if (queryError) {
          setBillingMessage(queryError.message);
          return;
        }
        setCurrentSubscription(data as BillingSubscription | null);
      });
    return () => { active = false; };
  }, [user?.id, testMode]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const result = params.get("billing");
    if (result === "success") {
      setBillingMessage(fr ? "Paiement terminé. Stripe confirme ton abonnement." : "Checkout completed. Stripe is confirming your subscription.");
    } else if (result === "cancelled") {
      setBillingMessage(fr ? "Paiement annulé. Aucun abonnement n’a été démarré." : "Checkout was cancelled. No subscription was started.");
    }
  }, [location.search, fr]);

  async function openBillingPortal() {
    setBillingBusy(true);
    setBillingMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke(testMode ? "billing-test" : "billing", {
        body: { action: "portal" },
      });
      if (invokeError) throw new Error(await getFunctionErrorMessage(invokeError));
      if (data?.error) throw new Error(data.error);
      if (!data?.url) throw new Error(text("Stripe did not return a billing portal link.", "Stripe n’a pas renvoyé de lien vers l’espace de facturation."));
      window.location.assign(data.url);
    } catch (cause) {
      setBillingMessage(getBillingErrorMessage(cause));
      setBillingBusy(false);
    }
  }

  async function handlePlanSelect(plan: VitraPlan) {
    if (currentSubscription) {
      await openBillingPortal();
      return;
    }
    if (plan.id === "custom") {
      navigate("/pricing/customize");
      return;
    }
    setBillingBusy(true);
    setBillingMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke(testMode ? "billing-test" : "billing", {
        body: {
          action: "checkout",
          planKey: plan.id,
          requestId: crypto.randomUUID(),
        },
      });
      if (invokeError) throw new Error(await getFunctionErrorMessage(invokeError));
      if (data?.error) throw new Error(data.error);
      if (!data?.url) throw new Error(text("Stripe did not return a Checkout link.", "Stripe n’a pas renvoyé de lien de paiement."));
      window.location.assign(data.url);
    } catch (cause) {
      setBillingMessage(getBillingErrorMessage(cause));
      setBillingBusy(false);
    }
  }

  async function handleLogout() {
    setSigningOut(true);
    setError("");
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : text("Could not log you out. Please try again.", "Impossible de te déconnecter. Réessaie."));
      setSigningOut(false);
    }
  }

  const visiblePlans = useMemo(() => plans.filter((plan) => plan.id === "pro" || plan.id === "premium"), []);
  const vitraPlans: VitraPlan[] = [
    ...visiblePlans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      description: fr ? plansFr[plan.id].description : plan.description,
      monthly: plan.price,
      features: fr ? plansFr[plan.id].features : plan.features,
      popular: Boolean(plan.highlighted),
    })),
    {
      id: "custom",
      name: "Custom",
      description: text("A tailored setup with flexible features and pricing.", "Une offre sur mesure, avec les fonctions et le prix qui te conviennent."),
      monthly: 6.99,
      startingAt: true,
      features: [
        text("A plan tailored to your needs", "Une offre adaptée à tes besoins"),
        text("Choose the features you need", "Tu choisis les fonctions utiles"),
        text("Flexible configuration", "Configuration flexible"),
        text("Personalised pricing", "Prix personnalisé"),
      ],
    },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#060606] text-white">
      <style>{pageStyles}</style>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.07),transparent_68%)]" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-2 pt-10 sm:px-6 sm:pt-14">
        {testMode && (
          <div role="status" className="mx-auto mb-6 max-w-2xl rounded-xl border border-amber-400/35 bg-amber-300/10 px-4 py-3 text-center text-xs font-semibold tracking-wide text-amber-100">
            {text("TEST MODE — Sandbox Stripe. No real payment will be collected.", "MODE TEST — Stripe Sandbox. Aucun paiement réel ne sera prélevé.")}
          </div>
        )}
        <div role="group" aria-label={text("Language", "Langue")} className="mb-6 flex justify-end gap-1 text-xs font-semibold">
          {([["fr", "Français"], ["en", "English"]] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              lang={id}
              aria-pressed={language === id}
              onClick={() => setLanguage(id)}
              className={`h-9 rounded-full px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${language === id ? "bg-white/15 text-white" : "text-white/60 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <header className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
          <h1 className="text-4xl font-semibold leading-[1.05] tracking-[-0.06em] sm:text-5xl md:text-[72px]">
            <span className="sw-line">
              <span style={delay(100)}>{text("Every subscription.", "Tes abonnements.")}</span>
            </span>
            <span className="sw-line">
              <span className="sw-shine" style={delay(220)}>{text("Under control.", "Sous contrôle.")}</span>
            </span>
          </h1>
          <p style={delay(360)} className="sw-rise mt-5 max-w-xl text-sm leading-7 text-white/55 sm:text-[15px]">
            {text("Choose the level of control that fits the way you manage your subscriptions.", "Choisis l’offre qui correspond à ta façon de gérer tes abonnements.")}
          </p>

          {user && (
            <div style={delay(440)} className="sw-rise mt-7 inline-flex max-w-full items-center gap-3 rounded-full border border-white/15 bg-white/[0.065] py-1.5 pl-4 pr-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.24)] backdrop-blur-2xl">
              <span className="max-w-[220px] truncate text-xs text-white/70">{user.email}</span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={signingOut}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 text-[11px] font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:pointer-events-none disabled:opacity-50"
              >
                <LogOut size={13} aria-hidden="true" />
                {signingOut ? text("Signing out…", "Déconnexion…") : text("Log out", "Se déconnecter")}
              </button>
            </div>
          )}
        </header>

        {pending && (
          <div style={delay(540)} className="sw-rise mx-auto mt-8 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.07] p-4 text-left text-sm text-white/80 shadow-[0_16px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl">
            <p>
              <span className="block text-xs text-white/50">{text("Your first subscription", "Ton premier abonnement")}</span>
              <span className="font-semibold text-white">{pending.name}</span>
            </p>
            <p className="text-lg font-semibold tabular-nums text-white">
              {new Intl.NumberFormat(fr ? "fr-FR" : "en-GB", { style: "currency", currency: pending.currency }).format(pending.amount)}
            </p>
          </div>
        )}
        {currentSubscription && (
          <div style={delay(560)} className="sw-rise mx-auto mt-6 flex w-full max-w-2xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/[0.07] p-4 text-left shadow-[0_16px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl">
            <div>
              <p className="text-xs text-white/50">{text("Your current plan", "Ton offre actuelle")}</p>
              <p className="mt-1 text-sm font-semibold capitalize text-white">{currentSubscription.plan_key}</p>
              <p className="mt-1 text-xs text-white/50">
                {currentSubscription.cancel_at_period_end
                  ? text("Scheduled to end at the current billing period.", "Prend fin au terme de la période de facturation en cours.")
                  : text("Your subscription is " + currentSubscription.status + ".", "Ton abonnement est " + (STATUS_FR[currentSubscription.status] ?? currentSubscription.status) + ".")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void openBillingPortal()}
              disabled={billingBusy}
              className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-50"
            >
              {text("Manage subscription", "Gérer mon abonnement")}
            </button>
          </div>
        )}
      </div>

      <div style={delay(620)} className="sw-rise relative z-10">
        <VitraPricing
          plans={vitraPlans}
          image="/banana-pricing.png"
          currency="€"
          ctaLabel={billingBusy ? text("Please wait…", "Un instant…") : currentSubscription ? text("Manage billing", "Gérer la facturation") : text("Subscribe", "S’abonner")}
          language={language}
          disabled={!PAYMENTS_ENABLED || billingBusy}
          onSelect={handlePlanSelect}
          className="subwatch-vitra-pricing"
        />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center gap-5 px-4 pb-10 pt-1 sm:px-6">
        {!PAYMENTS_ENABLED && (
          <p className="max-w-2xl text-center text-[11px] leading-5 text-white/40">
            {text("Plan selection and online payment will be available when checkout is connected.", "Le choix d’une offre et le paiement en ligne seront disponibles une fois le paiement connecté.")}
          </p>
        )}
        {billingMessage && (
          <p role="status" className="max-w-2xl rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 text-center text-xs text-white/75">
            {billingMessage}
          </p>
        )}
        {error && (
          <p role="alert" className="sw-shake rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        )}
        <footer className="flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-[10px] text-white/40">
          <a className="sw-link px-3 py-1.5" href="/sales-terms">{text("Terms of Sale", "Conditions de vente")}</a>
          <a className="sw-link px-3 py-1.5 hover:text-white/90" href="/cancel-subscription">{text("Cancel your contract", "Résilier votre contrat")}</a>
          <a className="sw-link px-3 py-1.5 hover:text-white/90" href="/withdraw">{text("Withdraw from contract", "Se rétracter du contrat")}</a>
        </footer>
      </div>
    </main>
  );
}
