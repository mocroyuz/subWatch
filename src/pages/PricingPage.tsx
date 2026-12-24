import { useEffect, useState } from "react";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { glowStyles, PlanColumns, type PlanColumn } from "../components/pricing/PlanColumns";
import { ConfirmPlanChange } from "../components/pricing/ConfirmPlanChange";
import { useAccess } from "../context/AccessContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { plans, plansFr } from "../data/mock";
import { BILLING_FUNCTION, BILLING_TABLE, LIVE_PAYMENTS, PAYMENTS_ENABLED } from "../lib/pro";
import { supabase } from "../lib/supabase";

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
  // These two tell the publisher how to set the sandbox up: a customer has no use for them.
  if (LIVE_PAYMENTS) return message;
  if (/No such price/i.test(message)) {
    return "Stripe Sandbox ne trouve pas ce tarif dans le compte configuré. Dans Supabase, remplace STRIPE_SECRET_KEY par la clé secrète Sandbox du compte de test (acct_1UpbXx2OkPSJs9Iw), puis réessaie. Le tarif Premium existe bien dans ce compte.";
  }
  if (/Stripe is not configured.*STRIPE_SECRET_KEY/i.test(message)) {
    return "Stripe Sandbox n'est pas configuré. Ajoute STRIPE_SECRET_KEY et STRIPE_WEBHOOK_SECRET dans les secrets Supabase.";
  }
  return message;
}

const STATUS_FR: Record<string, string> = {
  active: "actif", trialing: "en période d’essai", past_due: "en retard de paiement", unpaid: "impayé", paused: "en pause",
};

type BillingSubscription = {
  plan_key: "pro" | "premium" | "custom";
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
};

/** Asks Stripe directly whether a checkout was paid, in case its webhook has not arrived. */
async function syncPayment(): Promise<boolean> {
  const { data } = await supabase.functions.invoke(BILLING_FUNCTION, { body: { action: "sync" } }).catch(() => ({ data: null }));
  return data?.active === true;
}

export function PricingPage() {
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const fr = language === "fr";
  const text = (english: string, french: string) => (fr ? french : english);
  const navigate = useNavigate();
  const location = useLocation();
  const access = useAccess();
  const { status: accessStatus, refresh: refreshAccess } = access;
  const mustPay = accessStatus === "none";
  const deletesUnpaid = access.status === "none" && access.deletesUnpaid;
  const [confirming, setConfirming] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingMessage, setBillingMessage] = useState("");
  const [currentSubscription, setCurrentSubscription] = useState<BillingSubscription | null>();
  const [target, setTarget] = useState<"pro" | "premium" | null>(null);
  /** Stripe can move these from one plan to another. An unpaid or paused one is settled on Stripe first. */
  const canSwitch = !!currentSubscription && ["active", "trialing", "past_due"].includes(currentSubscription.status);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setCurrentSubscription(null);
      return () => { active = false; };
    }
    const billingClient = supabase as any;
    void billingClient
      .from(BILLING_TABLE)
      .select("plan_key,status,cancel_at_period_end,current_period_end")
      .eq("user_id", user.id)
      .in("status", ["active", "trialing", "past_due", "unpaid", "paused"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data, error: queryError }: { data: BillingSubscription | null; error: { message: string } | null }) => {
        if (!active) return;
        if (queryError) {
          setCurrentSubscription(null);
          setBillingMessage(queryError.message);
          return;
        }
        setCurrentSubscription(data as BillingSubscription | null);
      });
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const result = params.get("billing");
    if (result === "success") {
      setBillingMessage(fr ? "Paiement terminé. Stripe confirme ton abonnement." : "Checkout completed. Stripe is confirming your subscription.");
    } else if (result === "cancelled") {
      setBillingMessage(fr ? "Paiement annulé. Aucun abonnement n’a été démarré." : "Checkout was cancelled. No subscription was started.");
    }
  }, [location.search, fr]);

  // Back from Stripe: the plan opens as soon as the webhook has recorded the payment.
  useEffect(() => {
    if (new URLSearchParams(location.search).get("billing") !== "success") return;
    let active = true;
    let timer: number | undefined;
    let tries = 0;
    setConfirming(true);
    const check = async () => {
      if (tries % 5 === 0) await syncPayment();
      const status = await refreshAccess();
      if (!active) return;
      if (status === "plan") return navigate("/app", { replace: true });
      if (++tries >= 30) return setConfirming(false);
      timer = window.setTimeout(() => void check(), 2000);
    };
    void check();
    return () => { active = false; window.clearTimeout(timer); };
  }, [location.search, refreshAccess, navigate]);

  // Someone who paid but closed the tab before coming back must not stay locked out.
  useEffect(() => {
    if (!mustPay || new URLSearchParams(location.search).get("billing") === "success") return;
    void syncPayment().then(async (found) => {
      if (found && (await refreshAccess()) === "plan" && window.location.pathname === "/pricing") navigate("/app", { replace: true });
    });
  }, [mustPay, location.search, refreshAccess, navigate]);

  async function openBillingPortal() {
    setBillingBusy(true);
    setBillingMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke(BILLING_FUNCTION, {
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

  async function handlePlanSelect(plan: PlanColumn) {
    if (currentSubscription && !canSwitch) {
      await openBillingPortal();
      return;
    }
    if (plan.id === "custom") {
      navigate("/pricing/customize");
      return;
    }
    if (canSwitch) return setTarget(plan.id === "premium" ? "premium" : "pro");
    setBillingBusy(true);
    setBillingMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke(BILLING_FUNCTION, {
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

  const billingLabel = billingBusy ? text("Please wait…", "Un instant…") : currentSubscription && !canSwitch ? text("Manage billing", "Gérer la facturation") : null;
  const isCurrent = (id: string) => canSwitch && currentSubscription?.plan_key === id;
  const planColumns: PlanColumn[] = [
    ...plans.filter((plan) => plan.id === "pro" || plan.id === "premium").map((plan) => ({
      id: plan.id,
      name: plan.name,
      monthly: plan.price,
      features: fr ? plansFr[plan.id].features : plan.features,
      current: isCurrent(plan.id),
      cta: billingLabel ?? (isCurrent(plan.id) ? text("Your current plan", "Ton offre actuelle") : canSwitch ? text(`Switch to ${plan.name}`, `Passer à ${plan.name}`) : text(`Subscribe to ${plan.name}`, `S’abonner à ${plan.name}`)),
    })),
    {
      id: "custom",
      name: "Custom",
      monthly: 6.99,
      startingAt: true,
      features: [
        text("A plan tailored to your needs", "Une offre adaptée à tes besoins"),
        text("Choose the features you need", "Tu choisis les fonctions utiles"),
        text("Flexible configuration", "Configuration flexible"),
        text("Personalised pricing", "Prix personnalisé"),
      ],
      cta: billingLabel ?? (isCurrent("custom") ? text("Change my options", "Changer mes options") : text("Build my plan", "Composer mon offre")),
    },
  ];
  const footerLink = "inline-flex min-h-11 items-center underline-offset-4 hover:text-white hover:underline";
  const notice = "mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-white/15 bg-white/[0.06] px-6 py-4 text-[13px]";

  return (
    <main className="gl-enter relative isolate min-h-screen overflow-x-clip bg-black px-4 pb-6 text-white [&_:focus-visible]:outline-white sm:px-8">
      <style>{glowStyles}</style>
      <div className="gl gl-page -z-10" aria-hidden="true"><i /><i /><i /></div>
      <div className="mx-auto w-full max-w-[1180px]">
        {/* Wider than the plans, so the logo sits near the edge of the window. */}
        <div className="flex w-full items-center justify-between gap-4 py-5 max-[23.4rem]:gap-2 sm:px-5">
          {mustPay ? (
            <img src="/banana_logo.webp" alt="Banana Sub" draggable={false} className="h-8 w-auto" />
          ) : (
            <Link to="/app" aria-label={text("Back to the dashboard", "Retour au tableau de bord")} className="block">
              <img src="/banana_logo.webp" alt="" draggable={false} className="h-8 w-auto" />
            </Link>
          )}
          <Link to="/help" className="ml-auto inline-flex min-h-11 items-center px-1 text-[13px] font-medium text-white/85 underline-offset-4 hover:text-white hover:underline">{text("Help", "Aide")}</Link>
          <div role="group" aria-label={text("Language", "Langue")} className="flex gap-1 rounded-full bg-black/70 p-1 text-[13px] font-medium">
            {([["fr", "Français"], ["en", "English"]] as const).map(([id, label]) => (
              <button key={id} type="button" lang={id} aria-pressed={language === id} onClick={() => setLanguage(id)}
                className={`h-10 rounded-full px-4 ${language === id ? "bg-white text-black" : "text-white/80 hover:text-white"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="pb-10 pt-10 lg:pt-14">

          {currentSubscription && (
            <Link to="/app/settings" className="mb-6 inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-white/80 underline-offset-4 hover:text-white hover:underline"><ArrowLeft size={16} aria-hidden="true" />{text("Back to Settings", "Retour aux paramètres")}</Link>
          )}
          <header className="mb-12">
            <h1 className="max-w-[560px] text-[38px] font-medium leading-[1.05] tracking-[-0.045em] sm:text-[54px]">{text("Smart pricing for every subscription", "Le bon prix pour tous tes abonnements")}</h1>
            <p className="mt-4 max-w-[520px] text-[15px] leading-6 text-white/75">{text("Choose the level of control that fits the way you manage your subscriptions.", "Choisis l’offre qui correspond à ta façon de gérer tes abonnements.")}</p>
            {mustPay && (
              <p className="mt-3 max-w-[520px] text-[15px] leading-6">{text("A plan is needed to open the app.", "Une offre est nécessaire pour accéder à l’application.")}{deletesUnpaid && text(" Without payment, your account and what you added are deleted.", " Sans paiement, ton compte et ce que tu as ajouté sont supprimés.")}</p>
            )}
          </header>

          {currentSubscription && (
            <section className={notice}>
              <div>
                <p className="text-white/65">{text("Your current plan", "Ton offre actuelle")}</p>
                <p className="text-[15px] font-medium capitalize">{currentSubscription.plan_key}</p>
                <p className="text-white/65">
                  {currentSubscription.cancel_at_period_end
                    ? text("Scheduled to end at the current billing period.", "Prend fin au terme de la période de facturation en cours.")
                    : text("Your subscription is " + currentSubscription.status + ".", "Ton abonnement est " + (STATUS_FR[currentSubscription.status] ?? currentSubscription.status) + ".")}
                </p>
              </div>
              <button type="button" onClick={() => void openBillingPortal()} disabled={billingBusy} className="gl-btn gl-btn-main h-11 px-5 text-[14px] font-medium disabled:opacity-50">
                {text("Manage subscription", "Gérer mon abonnement")}
              </button>
            </section>
          )}
          {billingMessage && (
            <p role="status" className={notice}>
              {billingMessage}
              {confirming && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            </p>
          )}
          {error && <p role="alert" className="mb-3 rounded-[24px] border border-red-400/40 bg-[#2a1111] px-4 py-3.5 text-[13px] text-red-200">{error}</p>}

          <PlanColumns plans={planColumns} language={language} disabled={!PAYMENTS_ENABLED || billingBusy || confirming || (!!user && currentSubscription === undefined)} onSelect={(plan) => void handlePlanSelect(plan)} />

          {target && <ConfirmPlanChange plan={target} priceCents={Math.round((plans.find((plan) => plan.id === target)?.price ?? 0) * 100)} language={language} onClose={() => setTarget(null)} />}

          {!LIVE_PAYMENTS && (
            <p role="status" className="mt-6 text-center text-[13px] text-white/65">{text("Test mode: no real payment will be collected.", "Mode test : aucun paiement réel ne sera prélevé.")}</p>
          )}
          {!PAYMENTS_ENABLED && (
            <p className="mt-3 text-center text-[13px] text-white/65">
              {text("Plan selection and online payment will be available when checkout is connected.", "Le choix d’une offre et le paiement en ligne seront disponibles une fois le paiement connecté.")}
            </p>
          )}
        </div>

        <footer className="mt-3 flex flex-wrap items-center justify-between gap-x-8 text-[13px] text-white/60">
          <div className="flex flex-wrap gap-x-6">
            <a className={footerLink} href="/sales-terms">{text("Terms of Sale", "Conditions de vente")}</a>
            <a className={footerLink} href="/cancel-subscription">{text("Cancel your contract", "Résilier votre contrat")}</a>
            <a className={footerLink} href="/withdraw">{text("Withdraw from contract", "Se rétracter du contrat")}</a>
          </div>
          {user && (
            <p className="flex flex-wrap items-center gap-x-3">
              <span className="break-all">{user.email}</span>
              <button type="button" onClick={() => void handleLogout()} disabled={signingOut} className={`${footerLink} font-medium text-white disabled:opacity-50`}>
                {signingOut ? text("Signing out…", "Déconnexion…") : text("Log out", "Se déconnecter")}
              </button>
            </p>
          )}
        </footer>
      </div>
    </main>
  );
}
