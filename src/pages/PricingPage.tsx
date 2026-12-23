import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BananaPricing, type BananaPlan } from "../components/pricing/BananaPricing";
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
@font-face { font-family: "Bagel Fat One"; src: url("/fonts/bagel-fat-one-latin-400-normal.woff2") format("woff2"); font-display: swap; }
.bn-page { background: #ffd21f; color: #3a2710; }
.bn-page :focus-visible { outline: 3px solid #3a2710; outline-offset: 3px; }
.bn-fat { font-family: "Bagel Fat One", "Inter Variable", sans-serif; font-weight: 400; letter-spacing: -.01em; }
.bn-stage { container-type: inline-size; }
.bn-sticker { position: absolute; translate: -50% -50%; display: grid; place-content: center; justify-items: center; width: clamp(97px, 21cqw, 214px); aspect-ratio: 1.32; border-radius: 50%; border: clamp(4px, .7cqw, 7px) solid #fff; color: #fff; text-align: center; cursor: pointer; box-shadow: 0 2px 0 rgba(58,39,16,.35), 0 8px 14px -6px rgba(58,39,16,.55); transition: scale .25s cubic-bezier(.3,1.6,.5,1); }
.bn-sticker::before { content: ""; position: absolute; inset: 5%; border-radius: 50%; border: 1.5px solid rgba(255,255,255,.55); }
.bn-sticker:hover { scale: 1.05; }
.bn-sticker:has(:checked) { scale: 1.08; z-index: 1; outline: clamp(3px, .5cqw, 5px) solid #3a2710; }
.bn-sticker:has(:focus-visible) { outline: 5px solid #3a2710; outline-offset: 4px; }
.bn-sticker-name { font-size: clamp(18px, 4cqw, 40px); line-height: 1; }
.bn-sticker-price { margin-top: .25em; font-size: clamp(12px, 1.9cqw, 18px); font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.bn-cta { margin-top: 28px; width: 100%; min-height: 68px; padding: 14px 28px; border-radius: 999px; background: #3a2710; color: #ffd21f; font-size: 24px; line-height: 1.15; transition: background .2s; }
.bn-cta:hover { background: #221607; }
.bn-cta:disabled { opacity: .55; cursor: default; }
.bn-open { animation: bn-open .35s cubic-bezier(.22,1,.36,1); }
@keyframes bn-open { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 -20px 0); } }
@media (prefers-reduced-motion: reduce) { .bn-sticker, .bn-cta { transition: none; } .bn-open { animation: none; } }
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

  async function handlePlanSelect(plan: BananaPlan) {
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

  const billingLabel = billingBusy ? text("Please wait…", "Un instant…") : currentSubscription ? text("Manage billing", "Gérer la facturation") : null;
  const bananaPlans: BananaPlan[] = [
    ...plans.filter((plan) => plan.id === "pro" || plan.id === "premium").map((plan) => ({
      id: plan.id,
      name: plan.name,
      description: fr ? plansFr[plan.id].description : plan.description,
      monthly: plan.price,
      features: fr ? plansFr[plan.id].features : plan.features,
      cta: billingLabel ?? text(`Subscribe to ${plan.name}`, `S’abonner à ${plan.name}`),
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
      cta: billingLabel ?? text("Build my plan", "Composer mon offre"),
    },
  ];
  const note = "mx-auto mt-6 flex w-full max-w-2xl flex-wrap items-center justify-between gap-4 rounded-[28px] border-[3px] border-[#3a2710] bg-[#fff4c7] px-6 py-4";
  const footerLink = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

  return (
    <main className="bn-page min-h-screen overflow-x-clip">
      <style>{pageStyles}</style>
      {testMode && (
        <p role="status" className="bg-[#3a2710] px-4 py-2.5 text-center text-[13px] font-semibold text-[#ffe98a]">
          {text("Test mode, Stripe Sandbox. No real payment will be collected.", "Mode test, Stripe Sandbox. Aucun paiement réel ne sera prélevé.")}
        </p>
      )}

      <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[14px] font-semibold">
          <Link to="/app" className={footerLink}>{text("Back to the app", "Retour à l’application")}</Link>
          <div role="group" aria-label={text("Language", "Langue")} className="flex gap-1">
            {([["fr", "Français"], ["en", "English"]] as const).map(([id, label]) => (
              <button key={id} type="button" lang={id} aria-pressed={language === id} onClick={() => setLanguage(id)}
                className={`h-10 rounded-full px-4 ${language === id ? "bg-[#3a2710] text-[#ffd21f]" : "hover:bg-[#3a2710]/10"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <header className="mx-auto max-w-4xl pt-8 text-center sm:pt-10">
          <h1 className="bn-fat text-[52px] leading-[.95] sm:text-[84px] lg:text-[112px]">{text("Pick your banana", "Choisis ta banane")}</h1>
          <p className="mx-auto mt-6 max-w-lg text-balance sm:mt-8 text-[17px] font-medium leading-7">
            {text("Each sticker is a plan. Tap one to see what is inside.", "Chaque autocollant est une offre. Touche-le pour voir ce qu’il y a dedans.")}
          </p>
        </header>

        {pending && (
          <div className={note}>
            <p>
              <span className="block text-[13px]">{text("Your first subscription", "Ton premier abonnement")}</span>
              <span className="text-[17px] font-semibold">{pending.name}</span>
            </p>
            <p className="text-[20px] font-semibold tabular-nums">
              {new Intl.NumberFormat(fr ? "fr-FR" : "en-GB", { style: "currency", currency: pending.currency }).format(pending.amount)}
            </p>
          </div>
        )}
        {currentSubscription && (
          <div className={note}>
            <div>
              <p className="text-[13px]">{text("Your current plan", "Ton offre actuelle")}</p>
              <p className="text-[17px] font-semibold capitalize">{currentSubscription.plan_key}</p>
              <p className="text-[13px]">
                {currentSubscription.cancel_at_period_end
                  ? text("Scheduled to end at the current billing period.", "Prend fin au terme de la période de facturation en cours.")
                  : text("Your subscription is " + currentSubscription.status + ".", "Ton abonnement est " + (STATUS_FR[currentSubscription.status] ?? currentSubscription.status) + ".")}
              </p>
            </div>
            <button type="button" onClick={() => void openBillingPortal()} disabled={billingBusy} className="min-h-11 rounded-full bg-[#3a2710] px-5 text-[14px] font-semibold text-[#ffd21f] disabled:opacity-50">
              {text("Manage subscription", "Gérer mon abonnement")}
            </button>
          </div>
        )}
      </div>

      <div className="mt-8 sm:mt-6">
        <BananaPricing plans={bananaPlans} language={language} disabled={!PAYMENTS_ENABLED || billingBusy} onSelect={(plan) => void handlePlanSelect(plan)} />
      </div>

      <div className="bg-[#fff4c7] px-4 pb-10 text-center">
        {!PAYMENTS_ENABLED && (
          <p className="mx-auto max-w-2xl pb-6 text-[14px]">
            {text("Plan selection and online payment will be available when checkout is connected.", "Le choix d’une offre et le paiement en ligne seront disponibles une fois le paiement connecté.")}
          </p>
        )}
        {billingMessage && <p role="status" className="mx-auto mb-8 max-w-2xl rounded-[20px] border-[3px] border-[#3a2710] px-5 py-3 text-[15px] font-medium">{billingMessage}</p>}
        {error && <p role="alert" className="mx-auto mb-8 max-w-2xl rounded-[20px] bg-[#b9301f] px-5 py-3 text-[15px] font-medium text-white">{error}</p>}
        {user && (
          <p className="flex flex-wrap items-center justify-center gap-x-3 text-[14px]">
            <span className="break-all">{user.email}</span>
            <button type="button" onClick={() => void handleLogout()} disabled={signingOut} className={`${footerLink} font-semibold underline disabled:opacity-50`}>
              {signingOut ? text("Signing out…", "Déconnexion…") : text("Log out", "Se déconnecter")}
            </button>
          </p>
        )}
        <footer className="mt-2 flex flex-wrap justify-center gap-x-8 text-[14px]">
          <a className={footerLink} href="/sales-terms">{text("Terms of Sale", "Conditions de vente")}</a>
          <a className={footerLink} href="/cancel-subscription">{text("Cancel your contract", "Résilier votre contrat")}</a>
          <a className={footerLink} href="/withdraw">{text("Withdraw from contract", "Se rétracter du contrat")}</a>
        </footer>
      </div>
    </main>
  );
}
