import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CreditCard, LoaderCircle } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAccess } from "../context/AccessContext";
import { useAuth } from "../context/AuthContext";
import { BASE_PRICE_CENTS, featureOptions, type CustomFeatureKey } from "../data/customPlan";
import { plans } from "../data/mock";
import type { PlanKey } from "../lib/access";
import { PlanActionUnavailableError, readRecordedPlan, requestPlan, type PlanDetails } from "../services/planService";
import { BILLING_FUNCTION } from "../lib/pro";
import { supabase } from "../lib/supabase";

const NAMES: Record<PlanKey, string> = { pro: "Pro", premium: "Premium", custom: "Custom" };
const priceOf = (plan: PlanKey, options: CustomFeatureKey[]) => plan === "custom"
  ? featureOptions.reduce((total, option) => total + (options.includes(option.key) ? option.priceCents : 0), BASE_PRICE_CENTS)
  : Math.round((plans.find((item) => item.id === plan)?.price ?? 0) * 100);

/** The user's own Banana Sub plan: what it is, its dates, and how to change or stop it. */
export function PlanSettings({ language }: { language: "en" | "fr" }) {
  const fr = language === "fr";
  const text = (english: string, french: string) => (fr ? french : english);
  const { user } = useAuth();
  const { refresh } = useAccess();
  const userId = user?.id;
  const [plan, setPlan] = useState<PlanDetails | null>();
  const [popup, setPopup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Back from the plans page, after a change.
  const changed = (useLocation().state as { planChanged?: PlanKey } | null)?.planChanged;
  const [notice, setNotice] = useState(changed ? text(`You are now on ${NAMES[changed]}.`, `Vous êtes maintenant sur l’offre ${NAMES[changed]}.`) : "");

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void (async () => {
      const recorded = await readRecordedPlan(userId).catch(() => null);
      if (active && recorded) setPlan(recorded);
      // Stripe knows the exact start date and price, and any change made in its own pages.
      const live = await requestPlan({ action: "details" }).catch(() => recorded);
      if (active) setPlan(live);
    })();
    return () => { active = false; };
  }, [userId]);

  const day = (iso: string | null) => iso
    ? new Intl.DateTimeFormat(fr ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso))
    : "–";
  const money = (cents: number) => new Intl.NumberFormat(fr ? "fr-FR" : "en-GB", { style: "currency", currency: "EUR" }).format(cents / 100);

  function askToCancel() {
    setError("");
    setNotice("");
    setPopup(true);
  }

  function close() {
    if (busy) return;
    setPopup(false);
    setError("");
  }

  async function run(request: Parameters<typeof requestPlan>[0], done: (next: PlanDetails) => string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const next = await requestPlan(request);
      setPlan(next);
      setPopup(false);
      if (next) setNotice(done(next));
      void refresh();
    } catch (cause) {
      setError(cause instanceof PlanActionUnavailableError
        ? text("This is not active on the server yet.", "Cette action n’est pas encore active sur le serveur.")
        : text("Stripe refused the change, so nothing was modified. Check your card or try again.", "Stripe a refusé la modification, rien n’a changé. Vérifiez votre carte ou réessayez."));
    } finally {
      setBusy(false);
    }
  }

  async function openInvoices() {
    setBusy(true);
    setError("");
    const { data } = await supabase.functions.invoke(BILLING_FUNCTION, { body: { action: "portal" } }).catch(() => ({ data: null }));
    if (data?.url) return window.location.assign(data.url);
    setError(text("The Stripe page could not be opened. Try again.", "La page Stripe n’a pas pu s’ouvrir. Réessayez."));
    setBusy(false);
  }

  const price = plan ? plan.amountCents ?? priceOf(plan.plan, plan.customFeatureKeys) : 0;

  return (
    <section aria-labelledby="settings-plan">
      <header className="flex items-start gap-3.5">
        <span className="grid size-10 flex-none place-items-center rounded-[9px] bg-[var(--cb-glass-2)] text-[var(--cb-muted)]">
          <CreditCard size={18} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className="min-w-0 pt-0.5">
          <h2 id="settings-plan" className="text-[16px] font-semibold tracking-[-.02em]">{text("Your plan", "Votre offre")}</h2>
          <p className="cb-faint mt-0.5 text-[12.5px]">{text("The Banana Sub plan you pay for.", "L’offre Banana Sub que vous payez.")}</p>
        </div>
      </header>

      {plan === undefined && <p role="status" className="cb-faint mt-5 text-[12.5px]">{text("Loading your plan…", "Chargement de votre offre…")}</p>}
      {plan === null && <p className="cb-muted mt-5 text-[13px]">{text("No active plan was found.", "Aucune offre active n’a été trouvée.")}</p>}

      {plan && (
        <>
          <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-[26px] font-semibold leading-none tracking-[-.04em]">{NAMES[plan.plan]}</p>
            <p className="cb-muted text-[13.5px]">{money(price)} {text("per month", "par mois")}</p>
          </div>
          <dl className="mt-4 grid max-w-[520px] grid-cols-2 gap-4 text-[13px]">
            <div>
              <dt className="cb-faint text-[12px]">{text("Started on", "A commencé le")}</dt>
              <dd className="m-0 mt-0.5 font-semibold">{day(plan.startedAt)}</dd>
            </div>
            <div>
              <dt className="cb-faint text-[12px]">{plan.cancelAtPeriodEnd ? text("Ends on", "Se termine le") : text("Current period ends on", "Fin de la période en cours")}</dt>
              <dd className="m-0 mt-0.5 font-semibold">{day(plan.periodEnd)}</dd>
            </div>
          </dl>
          <p className="cb-muted mt-3 max-w-[560px] text-[12.5px] leading-relaxed">
            {plan.status === "past_due"
              ? text("The last payment failed. Update your card to keep your access.", "Le dernier paiement a échoué. Mettez votre carte à jour pour garder votre accès.")
              : plan.cancelAtPeriodEnd
                ? text("Your plan is cancelled. You keep your access until that date and pay nothing more.", "Votre offre est annulée. Vous gardez votre accès jusqu’à cette date et ne payez plus rien ensuite.")
                : text("It renews automatically on that date.", "Elle se renouvelle automatiquement à cette date.")}
          </p>
          {plan.duplicates > 0 && (
            <p className="mt-2 max-w-[560px] text-[12.5px] leading-relaxed text-[var(--cb-down)]">
              {text("You are paying for more than one subscription. Changing plan keeps only one, and cancelling stops them all.", "Vous payez plusieurs abonnements en même temps. Changer d’offre n’en garde qu’un, et annuler les arrête tous.")}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link to="/pricing" className="cb-btn cb-btn-ink">{text("Change plan", "Changer d’offre")}</Link>
            {plan.cancelAtPeriodEnd ? (
              <button type="button" className="cb-btn disabled:opacity-50" disabled={busy} onClick={() => void run({ action: "resume" }, () => text("Your plan continues.", "Votre offre continue."))}>{text("Resume my plan", "Reprendre mon offre")}</button>
            ) : (
              <button type="button" className="cb-btn disabled:opacity-50" disabled={busy} onClick={askToCancel}>{text("Cancel my plan", "Annuler mon offre")}</button>
            )}
            <button type="button" className="cb-btn cb-btn-ghost disabled:opacity-50" disabled={busy} onClick={() => void openInvoices()}>{text("Card and invoices", "Carte et factures")}</button>
          </div>
        </>
      )}
      <p role="status" className="cb-muted mt-3 text-[12.5px] empty:hidden">{notice}</p>
      {error && !popup && <p role="alert" className="mt-3 text-[12.5px] text-[var(--cb-down)]">{error}</p>}

      {plan && popup && (
        <Popup title={text("Cancel your plan?", "Annuler votre offre ?")} onClose={close}>
          <p className="cb-muted mt-2 text-[13px] leading-relaxed">
            {text(`You keep your access until ${day(plan.periodEnd)}. After that, the app closes until you choose a plan again.`, `Vous gardez votre accès jusqu’au ${day(plan.periodEnd)}. Ensuite, l’app se ferme jusqu’à ce que vous repreniez une offre.`)}
          </p>
          {error && <p role="alert" className="mt-3 text-[12.5px] text-[var(--cb-down)]">{error}</p>}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" autoFocus className="cb-btn cb-btn-sm max-lg:!h-11" disabled={busy} onClick={close}>{text("Keep my plan", "Garder mon offre")}</button>
            <button type="button" className="cb-btn cb-btn-sm max-lg:!h-11 !bg-red-600 !text-white hover:!bg-red-700 disabled:opacity-50" disabled={busy}
              onClick={() => void run({ action: "cancel" }, (next) => text(`Cancelled. Your access ends on ${day(next.periodEnd)}.`, `C’est annulé. Votre accès se termine le ${day(next.periodEnd)}.`))}>
              {busy && <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />}{text("Cancel my plan", "Annuler mon offre")}
            </button>
          </div>
        </Popup>
      )}

    </section>
  );
}

function Popup({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return createPortal(
    <div className="fixed inset-0 z-[95] grid place-items-center overflow-y-auto bg-black/50 p-4 text-[var(--cb-text)]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="cb-float w-full max-w-[440px] rounded-[22px] p-5" onClick={(event) => event.stopPropagation()}>
        <h2 className="text-[16px] font-semibold">{title}</h2>
        {children}
      </div>
    </div>,
    document.querySelector(".cb") ?? document.body,
  );
}
