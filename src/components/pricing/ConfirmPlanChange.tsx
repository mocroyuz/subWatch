import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAccess } from "../../context/AccessContext";
import type { CustomFeatureKey } from "../../data/customPlan";
import type { PlanKey } from "../../lib/access";
import { PlanActionUnavailableError, requestPlan } from "../../services/planService";

export const PLAN_NAMES: Record<PlanKey, string> = { pro: "Pro", premium: "Premium", custom: "Custom" };

/** Someone who already pays changes plan here: no second subscription, and nothing is charged before this answer. */
export function ConfirmPlanChange({ plan, options = [], priceCents, language, onClose }: {
  plan: PlanKey; options?: CustomFeatureKey[]; priceCents: number; language: "en" | "fr"; onClose: () => void;
}) {
  const fr = language === "fr";
  const text = (english: string, french: string) => (fr ? french : english);
  const navigate = useNavigate();
  const { refresh } = useAccess();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const price = new Intl.NumberFormat(fr ? "fr-FR" : "en-GB", { style: "currency", currency: "EUR" }).format(priceCents / 100);

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await requestPlan({ action: "change_plan", planKey: plan, customFeatureKeys: options });
      await refresh();
      navigate("/app/settings", { replace: true, state: { planChanged: plan } });
    } catch (cause) {
      setError(cause instanceof PlanActionUnavailableError
        ? text("This is not active on the server yet.", "Cette action n’est pas encore active sur le serveur.")
        : text("Stripe refused the change, so nothing was modified. Check your card or try again.", "Stripe a refusé la modification, rien n’a changé. Vérifie ta carte ou réessaie."));
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="change-plan-title" onClose={onClose}
      onCancel={(event) => { if (busy) event.preventDefault(); }}
      onClick={(event) => { if (event.target === dialog.current && !busy) dialog.current?.close(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-[440px] rounded-[24px] border border-white/15 p-0 backdrop:bg-black/70" style={{ background: "#161616", color: "#ffffff" }}>
      <div className="p-6">
        <h2 id="change-plan-title" className="text-[20px] font-medium tracking-[-.02em]">{text(`Switch to ${PLAN_NAMES[plan]} for ${price} per month?`, `Passer à ${PLAN_NAMES[plan]} pour ${price} par mois ?`)}</h2>
        <p className="mt-3 text-[14px] leading-6 text-white/75">
          {text("The change is immediate and replaces your current plan. Stripe charges your card the difference for the days left, or keeps it as credit if the new plan is cheaper.", "Le changement est immédiat et remplace ton offre actuelle. Stripe débite ta carte de la différence pour les jours restants, ou la garde en crédit si la nouvelle offre est moins chère.")}
        </p>
        {error && <p role="alert" className="mt-3 text-[14px] text-red-300">{error}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          <button type="button" disabled={busy} onClick={() => dialog.current?.close()} className="h-11 rounded-full border border-white/25 px-5 text-[14px] font-medium hover:bg-white/10 disabled:opacity-50">{text("Keep my plan", "Garder mon offre")}</button>
          <button type="button" disabled={busy} onClick={() => void confirm()} className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-medium hover:opacity-90 disabled:opacity-50" style={{ background: "#ffffff", color: "#0a0a0a" }}>
            {busy && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}{text("Confirm the change", "Confirmer le changement")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
