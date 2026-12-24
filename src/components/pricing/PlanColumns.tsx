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
  /** The plan already paid for: shown, but not selectable. */
  current?: boolean;
};

/** Light coming from the top of each card: right, across, left. */
const GLOWS = ["gl-right", "gl-across", "gl-left"];

export const glowStyles = `
.gl { position: absolute; pointer-events: none; }
/* Light in the top right corner of the page, straight on the black. */
.gl-page { top: 0; right: 0; width: min(760px, 100%); height: 470px; overflow: hidden; mask: linear-gradient(#000 55%, transparent); }
.gl-page i { position: absolute; border-radius: 50%; }
.gl-page i:nth-child(1) { top: -190px; right: -130px; width: 600px; height: 420px; background: #e09a00; filter: blur(60px); }
.gl-page i:nth-child(2) { top: -150px; right: 190px; width: 250px; height: 210px; background: #ffdf6b; filter: blur(44px); }
.gl-page i:nth-child(3) { top: -60px; right: -90px; width: 260px; height: 270px; background: #fffbe6; filter: blur(40px); }
/* Glass: a sheen, a bright rim that fades around the edge, and light caught inside. */
.gl-card { position: relative; isolation: isolate; overflow: hidden; border-radius: 36px; background: linear-gradient(165deg, rgba(255,255,255,.09), rgba(255,255,255,.03) 45%, rgba(247,209,30,.07)); box-shadow: inset 0 1px 1px rgba(255,255,255,.5), inset 0 -22px 44px -26px rgba(247,209,30,.38), inset 14px 0 30px -24px rgba(255,255,255,.35), inset -14px 0 30px -24px rgba(255,255,255,.35); }
.gl-card::after { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1.25px; background: linear-gradient(145deg, rgba(255,255,255,.95), rgba(255,255,255,.16) 26%, rgba(255,255,255,.05) 60%, rgba(255,226,120,.75)); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); pointer-events: none; }
.gl-light { inset: 0 0 auto; height: 230px; }
.gl-light::before, .gl-light::after { content: ""; position: absolute; border-radius: 50%; }
.gl-light::before { background: radial-gradient(closest-side, #f7c81e 52%, #ec9f00 70%, rgba(236,159,0,0)); filter: blur(12px); }
.gl-light::after { background: radial-gradient(closest-side, #fff 38%, #fff2b8 62%, rgba(255,222,110,.65) 82%, rgba(255,205,60,0)); filter: blur(9px); }
.gl-right::before { top: -150px; right: -110px; width: 390px; height: 290px; }
.gl-right::after { top: -128px; right: -82px; width: 310px; height: 218px; }
.gl-left::before { top: -150px; left: -110px; width: 390px; height: 290px; }
.gl-left::after { top: -128px; left: -82px; width: 310px; height: 218px; }
.gl-across::before { top: -188px; left: -22%; width: 144%; height: 350px; rotate: 4deg; }
.gl-across::after { top: -176px; left: -20%; width: 140%; height: 290px; rotate: 4deg; }
.gl-btn { position: relative; border-radius: 999px; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.06); box-shadow: inset 0 1px 1px rgba(255,255,255,.25); transition: background-color .25s; }
.gl-btn:hover:not(:disabled) { background: rgba(255,255,255,.13); }
.gl-btn::after { content: ""; position: absolute; left: 24%; right: 24%; bottom: -1px; height: 1.5px; background: linear-gradient(90deg, transparent, #fff, transparent); }
.gl-btn-main { background: #f7d11e; border-color: #f7d11e; color: #171717; box-shadow: 0 10px 34px -12px rgba(247,209,30,.7); }
.gl-btn-main:hover:not(:disabled) { background: #ffe15a; }
.gl-btn-main::after { display: none; }
@media (max-width: 640px) { .gl-page { height: 330px; } .gl-page i { scale: .62; transform-origin: 100% 0; } }
.gl-enter { animation: gl-enter .7s cubic-bezier(.22,1,.36,1); }
@keyframes gl-enter { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .gl-btn { transition: none; } .gl-enter { animation: none; } }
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
    <div className="grid gap-4 md:grid-cols-3 md:max-lg:gap-3">
      {plans.map((plan, index) => (
        <article key={plan.id} aria-labelledby={`plan-${plan.id}`} className="gl-card flex min-w-0 flex-col px-7 pb-7 pt-[120px] max-[23.4rem]:px-5 md:max-lg:px-5 md:max-lg:pb-5">
          <span className={`gl gl-light -z-10 ${GLOWS[index % GLOWS.length]}`} aria-hidden="true" />
          <h2 id={`plan-${plan.id}`} className="text-[22px] font-medium leading-tight tracking-[-0.03em]">{plan.name}</h2>
          <p className="mt-2 flex items-baseline whitespace-nowrap">
            {plan.startingAt && <span className="mr-2 md:max-lg:mr-1 text-[14px] text-white/70">{fr ? "dès" : "from"}</span>}
            <span className="text-[56px] font-normal md:max-lg:text-[38px] leading-none tracking-[-0.055em] tabular-nums">{price(plan.monthly)}</span>
            <span className="ml-1 text-[14px] text-white/70">{fr ? "/mois" : "/month"}</span>
          </p>

          <h3 className="mt-8 flex items-center gap-4 text-[13px] font-normal text-white/70 before:h-px before:flex-1 before:bg-white/15 after:h-px after:flex-1 after:bg-white/15">{fr ? "Inclus" : "Features"}</h3>
          <ul className="m-0 mt-5 grid list-none gap-3.5 p-0">
            {plan.features.map((feature) => (
              <li key={feature} className="flex items-start gap-3 text-[14px] leading-5 text-white/85">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/15 text-white"><Check size={11} strokeWidth={3} aria-hidden="true" /></span>
                {feature}
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-10">
            <button type="button" disabled={disabled || plan.current} onClick={() => onSelect(plan)} className={`gl-btn h-[52px] w-full text-[15px] font-medium disabled:cursor-not-allowed disabled:opacity-50 ${index === 1 ? "gl-btn-main" : ""}`}>
              {plan.cta}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
