import { Check } from "lucide-react";

export type PlanColumn = {
  id: string;
  name: string;
  monthly: number;
  features: string[];
  /** "From" price, for the plan the user composes. */
  startingAt?: boolean;
  /** What the button does for this plan. */
  cta: string;
};

/** Light coming from the top of each card: right, across, left. */
const GLOWS = ["gl-right", "gl-across", "gl-left"];

export const glowStyles = `
.gl { position: absolute; pointer-events: none; }
/* Glass: a faint sheen, a bright rim that fades around the edge, and soft light caught inside. */
.gl-card { position: relative; isolation: isolate; overflow: hidden; border-radius: 32px; background: linear-gradient(155deg, rgba(255,255,255,.1), rgba(255,255,255,.035) 38%, rgba(255,255,255,.06)); box-shadow: inset 0 1px 1px rgba(255,255,255,.35), inset 0 -14px 30px -18px rgba(255,255,255,.22), inset 10px 0 24px -18px rgba(255,255,255,.18), inset -10px 0 24px -18px rgba(255,255,255,.18); }
.gl-card::after { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; background: linear-gradient(150deg, rgba(255,255,255,.75), rgba(255,255,255,.12) 28%, rgba(255,255,255,.06) 62%, rgba(255,255,255,.45)); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); pointer-events: none; }
.gl-right, .gl-left { top: -72px; width: 68%; height: 124px; border-radius: 50%; background: #d3d3d6; box-shadow: 0 0 26px 20px #2410ff; filter: blur(9px); }
.gl-right { right: -6%; }
.gl-left { left: -6%; }
.gl-across { top: -48px; left: -12%; width: 124%; height: 104px; border-radius: 0 0 46% 54% / 0 0 26% 60%; background: linear-gradient(#fff 45%, #bdbdc4); box-shadow: 0 12px 20px 8px #2410ff; filter: blur(10px); rotate: 3deg; }
.gl-btn { position: relative; border-radius: 999px; border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.05); box-shadow: inset 0 1px 1px rgba(255,255,255,.18); transition: background-color .25s; }
.gl-btn:hover:not(:disabled) { background: rgba(255,255,255,.11); }
.gl-btn::after { content: ""; position: absolute; left: 26%; right: 26%; bottom: -1px; height: 1.5px; background: linear-gradient(90deg, transparent, #fff, transparent); }
.gl-btn-main { background: rgba(255,255,255,.2); border-color: rgba(255,255,255,.22); }
.gl-btn-main:hover:not(:disabled) { background: rgba(255,255,255,.27); }
@media (prefers-reduced-motion: reduce) { .gl-btn { transition: none; } }
`;

export function PlanColumns({ plans, language, disabled = false, onSelect }: {
  plans: PlanColumn[];
  language: "en" | "fr";
  disabled?: boolean;
  onSelect: (plan: PlanColumn) => void;
}) {
  const fr = language === "fr";
  const price = (n: number) => new Intl.NumberFormat(fr ? "fr-FR" : "en-IE", { style: "currency", currency: "EUR" }).format(n);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {plans.map((plan, index) => (
        <article key={plan.id} aria-labelledby={`plan-${plan.id}`} className="gl-card flex min-w-0 flex-col px-6 pb-6 pt-[72px]">
          <span className={`gl -z-10 ${GLOWS[index % GLOWS.length]}`} aria-hidden="true" />
          <h2 id={`plan-${plan.id}`} className="text-[16px] font-medium tracking-[-0.01em]">{plan.name}</h2>
          <p className="mt-1.5 flex items-baseline whitespace-nowrap">
            {plan.startingAt && <span className="mr-2 text-[14px] text-white/70">{fr ? "dès" : "from"}</span>}
            <span className="text-[50px] font-normal leading-none tracking-[-0.055em] tabular-nums">{price(plan.monthly)}</span>
            <span className="ml-1 text-[14px] text-white/70">{fr ? "/mois" : "/month"}</span>
          </p>

          <h3 className="mt-11 flex items-center gap-4 text-[13px] font-normal text-white/70 before:h-px before:flex-1 before:bg-white/15 after:h-px after:flex-1 after:bg-white/15">{fr ? "Inclus" : "Features"}</h3>
          <ul className="m-0 mt-5 grid list-none gap-2.5 p-0">
            {plan.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5 text-[13px] leading-5 text-white/75">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/10 text-white"><Check size={11} strokeWidth={3} aria-hidden="true" /></span>
                {feature}
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-10">
            <button type="button" disabled={disabled} onClick={() => onSelect(plan)} className={`gl-btn h-12 w-full text-[15px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 ${index === 1 ? "gl-btn-main" : ""}`}>
              {plan.cta}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
