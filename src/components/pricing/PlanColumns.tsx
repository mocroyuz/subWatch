import { ArrowUpRight, Check } from "lucide-react";

export type PlanColumn = {
  id: string;
  name: string;
  description: string;
  monthly: number;
  features: string[];
  /** "From" price, for the plan the user composes. */
  startingAt?: boolean;
  /** Gets the solid button. */
  main?: boolean;
  /** What the button does for this plan. */
  cta: string;
};

/** Every plan in one dashboard pane, split by thin lines, so they can be compared at a glance. */
export function PlanColumns({ plans, language, disabled = false, onSelect }: {
  plans: PlanColumn[];
  language: "en" | "fr";
  disabled?: boolean;
  onSelect: (plan: PlanColumn) => void;
}) {
  const fr = language === "fr";
  const price = (n: number) => new Intl.NumberFormat(fr ? "fr-FR" : "en-IE", { style: "currency", currency: "EUR" }).format(n);

  return (
    <section className="cb-pane grid min-w-0 divide-[var(--cb-line)] overflow-hidden max-lg:divide-y lg:grid-cols-3 lg:divide-x" aria-label={fr ? "Offres" : "Plans"}>
      {plans.map((plan) => (
        <article key={plan.id} className="flex min-w-0 flex-col p-5 sm:p-7" aria-labelledby={`plan-${plan.id}`}>
          <h2 id={`plan-${plan.id}`} className="text-[18px] font-semibold tracking-[-0.025em]">{plan.name}</h2>
          <p className="cb-muted mt-1 text-[13px] leading-5 lg:min-h-10">{plan.description}</p>
          <p className="mt-6 text-[42px] font-semibold leading-none tracking-[-0.055em] tabular-nums">{price(plan.monthly)}</p>
          <p className="cb-faint mt-2 text-[12.5px]">
            {plan.startingAt ? (fr ? "par mois, prix de départ" : "per month, starting price") : fr ? "par mois, facturé chaque mois" : "per month, billed monthly"}
          </p>
          <button type="button" disabled={disabled} onClick={() => onSelect(plan)} className={`cb-btn mt-6 !h-11 w-full disabled:cursor-not-allowed disabled:opacity-40 ${plan.main ? "cb-btn-ink" : ""}`}>
            {plan.cta}<ArrowUpRight size={16} aria-hidden="true" />
          </button>
          <ul className="m-0 mt-6 grid list-none gap-3 p-0">
            {plan.features.map((feature) => (
              <li key={feature} className="flex gap-2.5 text-[13.5px] leading-5">
                <Check size={16} strokeWidth={2.4} className="mt-0.5 shrink-0" aria-hidden="true" />{feature}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}
