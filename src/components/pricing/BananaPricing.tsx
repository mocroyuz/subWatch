import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";

export type BananaPlan = {
  id: string;
  name: string;
  description: string;
  monthly: number;
  features: string[];
  /** "From" price, for the plan the user composes. */
  startingAt?: boolean;
  /** What the main button does for this plan. */
  cta: string;
};

/** Where each label sits on the banana, following its curve. */
const SPOTS = [
  { left: "23%", top: "55%", turn: 17 },
  { left: "50%", top: "71%", turn: -2 },
  { left: "76.5%", top: "55%", turn: -21 },
];

/** Same flat yellow and brown as the logo. */
function Banana() {
  return (
    <svg viewBox="30 20 950 410" className="block w-full" aria-hidden="true">
      <path d="M52 86C74 262 262 418 506 418 742 418 900 292 940 116L958 50 906 34C894 96 862 142 806 168 722 206 616 214 508 210 350 204 204 168 104 66 82 44 48 54 52 86Z" fill="#f9d31c" />
      <path d="M150 122C250 206 390 238 520 238 640 238 762 222 842 170" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="9" strokeLinecap="round" />
      <path d="M52 86C48 54 82 44 104 66L124 85C106 108 82 122 57 126Z" fill="#5e4423" />
      <path d="M958 50 906 34 899 66C914 76 930 82 948 86Z" fill="#5e4423" />
    </svg>
  );
}

export function BananaPricing({ plans, language, disabled = false, onSelect }: {
  plans: BananaPlan[];
  language: "en" | "fr";
  disabled?: boolean;
  onSelect: (plan: BananaPlan) => void;
}) {
  const fr = language === "fr";
  const [selectedId, setSelectedId] = useState(plans[0]?.id);
  const plan = plans.find((item) => item.id === selectedId) ?? plans[0];
  const price = (n: number) => new Intl.NumberFormat(fr ? "fr-FR" : "en-IE", { style: "currency", currency: "EUR" }).format(n);
  if (!plan) return null;

  return (
    <>
      <section className="cb-pane min-w-0 overflow-hidden px-3 py-8 sm:px-8 sm:py-10">
        <fieldset className="bn-stage relative mx-auto w-full max-w-[780px] border-0 p-0">
          <legend className="sr-only">{fr ? "Choisir une offre" : "Choose a plan"}</legend>
          <Banana />
          {plans.map((item, index) => {
            const spot = SPOTS[index % SPOTS.length]!;
            return (
              <label key={item.id} className="bn-label" style={{ left: spot.left, top: spot.top, rotate: `${spot.turn}deg` }}>
                <input type="radio" name="plan" value={item.id} checked={item.id === plan.id} onChange={() => setSelectedId(item.id)} className="sr-only" />
                <span className="bn-name">{item.name}</span>
                <span className="bn-price">{item.startingAt ? (fr ? "dès " : "from ") : ""}{price(item.monthly)}</span>
              </label>
            );
          })}
        </fieldset>
      </section>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" aria-live="polite">
        <section className="cb-pane min-w-0 p-5 max-lg:order-2" aria-labelledby="plan-title">
          <h2 id="plan-title" className="text-[22px] font-semibold tracking-[-0.03em]">{plan.name}</h2>
          <p className="cb-muted mt-1 text-[13.5px]">{plan.description}</p>
          <ul className="m-0 mt-4 list-none divide-y divide-[var(--cb-line)] border-t border-[var(--cb-line)] p-0">
            {plan.features.map((feature) => (
              <li key={feature} className="flex items-center gap-3 py-2.5 text-[13.5px] font-medium">
                <Check size={16} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />{feature}
              </li>
            ))}
          </ul>
        </section>
        <section className="cb-pane min-w-0 self-start p-5" aria-label={fr ? "Prix" : "Price"}>
          <p className="cb-muted text-[12.5px] font-semibold">{plan.startingAt ? (fr ? `${plan.name}, à partir de` : `${plan.name}, starting at`) : plan.name}</p>
          <p className="mt-2 text-[42px] font-semibold leading-none tracking-[-0.055em] tabular-nums">{price(plan.monthly)}</p>
          <p className="cb-faint mt-2 text-[12.5px]">{fr ? "par mois, facturé chaque mois" : "per month, billed monthly"}</p>
          <button type="button" disabled={disabled} onClick={() => onSelect(plan)} className="cb-btn cb-btn-ink mt-5 !h-12 w-full disabled:cursor-not-allowed disabled:opacity-40">
            {plan.cta}<ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </section>
      </div>
    </>
  );
}
