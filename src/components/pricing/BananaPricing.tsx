/*
 * Fruit-sticker plan picker. The die-cut sticker idea comes from "Sticker Peel" (Louis Studios) on 21st.dev;
 * the banana, the stickers and the code are original.
 */
import { useState } from "react";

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

/** Where each sticker sits on the banana, following its curve. */
const SPOTS = [
  { left: "23.5%", top: "56%", turn: 13, color: "#1f6b3a" },
  { left: "50%", top: "69%", turn: -3, color: "#b9301f" },
  { left: "75.5%", top: "55%", turn: -17, color: "#1f4a94" },
];

function Banana() {
  return (
    <svg viewBox="0 0 1000 440" className="block w-full" aria-hidden="true">
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M52 86C74 262 262 418 506 418 742 418 900 292 940 116L958 50 906 34C894 96 862 142 806 168 722 206 616 214 508 210 350 204 204 168 104 66 82 44 48 54 52 86Z" fill="#fff" stroke="#fff" strokeWidth="34" />
        <path d="M52 86C74 262 262 418 506 418 742 418 900 292 940 116L958 50 906 34C894 96 862 142 806 168 722 206 616 214 508 210 350 204 204 168 104 66 82 44 48 54 52 86Z" fill="#ffdf3d" stroke="#3a2710" strokeWidth="9" />
        <path d="M66 140C122 292 296 400 506 400 716 400 862 304 916 160 868 270 716 350 506 350 300 350 134 270 66 140Z" fill="#f2b90f" />
        <path d="M150 128C250 214 390 246 520 246 640 246 760 230 840 178" fill="none" stroke="#fff1a3" strokeWidth="13" />
        <path d="M52 86C46 52 82 44 104 66L122 84C104 106 78 120 58 124Z" fill="#5e4423" stroke="#3a2710" strokeWidth="9" />
        <path d="M958 50 906 34 900 66 948 84Z" fill="#5e4423" stroke="#3a2710" strokeWidth="9" />
        <path d="M196 322l26 14M640 384l34-7M842 268l14-18" fill="none" stroke="#a9780c" strokeWidth="8" />
      </g>
    </svg>
  );
}

/** Skin hanging over the flesh: the page opens the way a banana does. */
function PeelEdge() {
  return (
    <svg viewBox="0 0 1440 170" preserveAspectRatio="none" className="absolute inset-x-0 top-0 block h-[84px] w-full sm:h-[150px]" aria-hidden="true">
      <path d="M0 0H1440V66C1404 60 1376 78 1350 112 1326 144 1296 146 1276 108 1256 68 1216 44 1160 44 1088 44 1046 72 1014 116 984 160 944 162 918 116 894 72 846 46 776 46 700 46 660 76 632 118 606 158 566 160 540 116 514 70 466 44 398 44 332 44 292 70 264 110 238 146 206 146 182 110 152 66 88 48 0 60Z" fill="#ffd21f" />
    </svg>
  );
}

const MiniBanana = () => (
  <svg viewBox="0 0 24 24" className="mt-0.5 size-6 shrink-0" aria-hidden="true">
    <path d="M3 6c1.600 8.500 7 12.500 13.500 11 2.600-.6 4.300-2 5-4-6 1.300-12-1-15.500-7.500C5 3.800 2.700 4.400 3 6Z" fill="#ffd21f" stroke="#3a2710" strokeWidth="1.800" strokeLinejoin="round" />
  </svg>
);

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
      <fieldset className="bn-stage relative z-10 mx-auto w-[calc(100%-16px)] max-w-[1040px] border-0 p-0">
        <legend className="sr-only">{fr ? "Choisis une offre" : "Choose a plan"}</legend>
        <Banana />
        {plans.map((item, index) => {
          const spot = SPOTS[index % SPOTS.length]!;
          return (
            <label key={item.id} className="bn-sticker" style={{ left: spot.left, top: spot.top, rotate: `${spot.turn}deg`, background: spot.color }}>
              <input type="radio" name="plan" value={item.id} checked={item.id === plan.id} onChange={() => setSelectedId(item.id)} className="sr-only" />
              <span className="bn-fat bn-sticker-name">{item.name}</span>
              <span className="bn-sticker-price">{item.startingAt ? (fr ? "dès " : "from ") : ""}{price(item.monthly)}</span>
            </label>
          );
        })}
      </fieldset>

      <section className="relative -mt-2 bg-[#fff4c7] pb-16 pt-[104px] sm:pb-20 sm:pt-[178px]" aria-live="polite" aria-label={fr ? `Offre ${plan.name}` : `${plan.name} plan`}>
        <PeelEdge />
        <div key={plan.id} className="bn-open mx-auto grid w-full max-w-5xl gap-10 px-5 sm:px-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-16">
          <div>
            <h2 className="bn-fat text-[44px] leading-none sm:text-[60px]">{plan.name}</h2>
            <p className="mt-3 max-w-md text-[17px] leading-7">{plan.description}</p>
            <ul className="m-0 mt-7 grid list-none gap-3.5 p-0">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-3 text-[16px] font-medium leading-7"><MiniBanana />{feature}</li>
              ))}
            </ul>
          </div>
          <div className="md:pt-2">
            {plan.startingAt && <p className="text-[16px] font-semibold">{fr ? "À partir de" : "Starting at"}</p>}
            <p className="bn-fat whitespace-nowrap text-[76px] leading-none sm:text-[104px] md:text-[96px] lg:text-[116px]">{price(plan.monthly)}</p>
            <p className="mt-5 text-[16px] font-semibold">{fr ? "par mois, facturé chaque mois" : "per month, billed monthly"}</p>
            <button type="button" disabled={disabled} onClick={() => onSelect(plan)} className="bn-cta bn-fat">{plan.cta}</button>
          </div>
        </div>
      </section>
    </>
  );
}
