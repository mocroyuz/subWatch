import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ArrowRight, Check } from "lucide-react";

export type VitraPlan = {
  id: string;
  name: string;
  description?: string;
  monthly: number;
  features: string[];
  popular?: boolean;
  startingAt?: boolean;
};

type Props = {
  plans: VitraPlan[];
  image: string;
  currency?: string;
  ctaLabel?: string;
  onSelect?: (plan: VitraPlan, billing: "monthly") => void;
  className?: string;
  water?: boolean;
  disabled?: boolean;
};

const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const delay = (seconds: number) => ({ "--vt-d": `${seconds}s` }) as CSSProperties;

function Odometer({ value, live, currency }: { value: number; live: boolean; currency: string }) {
  if (value === 0) return <span className="vt-price">Free</span>;
  const chars = value.toFixed(2).split("");
  return (
    <span className="vt-price" aria-hidden="true">
      <span>{currency}</span>
      {chars.map((char, i) =>
        char === "." ? (
          <span key={i}>.</span>
        ) : (
          <span key={i} className="vt-odo">
            <span className="vt-odo-col" style={{ transform: `translateY(`${live ? -Number(char) * 10 : 0}%)`, transitionDelay: `${i * 0.06}s` }}>
              {digits.map((d) => <span key={d}>{d}</span>)}
            </span>
          </span>
        ),
      )}
      <span className="vt-per">/month</span>
    </span>
  );
}

type CardProps = {
  plan: VitraPlan;
  index: number;
  live: boolean;
  selected: boolean;
  currency: string;
  ctaLabel: string;
  reduce: boolean;
  filter?: string;
  disabled: boolean;
  onSelect: (plan: VitraPlan) => void;
};

function PlanCard({ plan, index, live, selected, currency, ctaLabel, reduce, filter, disabled, onSelect }: CardProps) {
  const rx = useSpring(0, { stiffness: 140, damping: 20 });
  const ry = useSpring(0, { stiffness: 140, damping: 20 });
  const price = `${currency}${plan.monthly.toFixed(2)} per month`;

  const move = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    ry.set((x / r.width - 0.5) * 5);
    rx.set((0.5 - y / r.height) * 4);
    e.currentTarget.style.setProperty("--x", `${x}px`);
    e.currentTarget.style.setProperty("--y", `${y}px`);
  };

  const leave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <article className={`vt-slot${plan.popular ? " is-popular" : ""}${selected ? " is-selected" : ""}`} onPointerMove={move} onPointerLeave={leave}>
      <div className="vt-lift" style={delay(0.15 + index * 0.12)}>
        <motion.div className="vt-card" style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100, backdropFilter: filter }}>
          <div className="vt-rim" aria-hidden="true"><i /></div>
          <div className="vt-glare" aria-hidden="true" />

          <header className="vt-head">
            <div className="vt-top">
              <h3 className="vt-name">{plan.name}</h3>
              {plan.popular && <span className="vt-pop">Most popular</span>}
            </div>
            {plan.description && <p className="vt-desc">{plan.description}</p>}
            <p className="vt-from">{plan.startingAt ? "Starting at" : "Billed monthly"}</p>
            <p className="vt-amount">
              <Odometer value={plan.monthly} live={live} currency={currency} />
              <span className="vt-sr">{price}</span>
            </p>
          </header>

          <ul className="vt-feats">
            {plan.features.map((feature, i) => (
              <li className="vt-feat" key={feature} style={delay(0.55 + index * 0.1 + i * 0.05)}>
                <span className="vt-check"><Check size={12} strokeWidth={2.5} aria-hidden="true" /></span>
                {feature}
              </li>
            ))}
          </ul>

          <button type="button" className="vt-cta" disabled={disabled} onClick={() => onSelect(plan)}>
            <span>{ctaLabel}</span>
            {!disabled && <ArrowRight size={15} aria-hidden="true" />}
            <span className="vt-sr"> ({plan.name})</span>
          </button>
        </motion.div>
      </div>
    </article>
  );
}

export default function VitraPricing({ plans, image, currency = "€", ctaLabel = "Get Started", onSelect, className = "", water = true, disabled = false }: Props) {
  const reduce = useReducedMotion() ?? false;
  const [live, setLive] = useState(false);
  const [selected, setSelected] = useState(plans.find((p) => p.popular)?.id ?? plans[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const filterId = "vt-water-" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const x = useSpring(useMotionValue(0), { stiffness: 40, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 40, damping: 18 });

  // Sur mobile, centre la carte populaire au chargement.
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const card = el.children[Math.max(0, plans.findIndex((p) => p.popular))] as HTMLElement | undefined;
    if (card) el.scrollLeft = card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;
  }, [plans.length]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setLive(true), reduce ? 0 : 500);
    return () => window.clearTimeout(timeout);
  }, [reduce]);

  const lean = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set(((e.clientX - r.left) / r.width - 0.5) * -30);
    y.set(((e.clientY - r.top) / r.height - 0.5) * -18);
  };

  const choose = useCallback((plan: VitraPlan) => {
    setSelected(plan.id);
    setMessage(`${plan.name} selected.`);
    onSelect?.(plan, "monthly");
  }, [onSelect]);

  return (
    <section className={`vt-stage${reduce ? " vt-still" : ""} ${className}`} aria-label="Pricing" onPointerMove={lean}>
      <style>{css}</style>
      <motion.img className="vt-photo" src={image} alt="" aria-hidden="true" draggable={false} style={{ x, y }} />
      <div className="vt-shade" aria-hidden="true" />
      {water && (
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
          <filter id={filterId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.011" numOctaves={2} seed={7} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={46} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feGaussianBlur in="d" stdDeviation={7} result="b" />
            <feColorMatrix in="b" type="saturate" values="1.45" />
          </filter>
        </svg>
      )}
      <div ref={grid} className="vt-grid">
        {plans.map((plan, i) => (
          <PlanCard key={plan.id} plan={plan} index={i} live={live} selected={selected === plan.id} currency={currency} ctaLabel={ctaLabel} reduce={reduce} filter={water ? `url(#${filterId}) brightness(1.04)` : undefined} disabled={disabled} onSelect={choose} />
        ))}
      </div>
      <p className="vt-sr" aria-live="polite">{message}</p>
    </section>
  );
}

const css = `
.vt-stage{--ink:#0d0d0d;--cream:#f6f5f2;--ease:cubic-bezier(.16,1,.3,1);position:relative;isolation:isolate;overflow:hidden;padding:56px 16px;background:#060606;color:var(--cream);font-family:Inter,ui-sans-serif,system-ui,sans-serif}
.vt-stage *{box-sizing:border-box}
.vt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.vt-photo,.vt-shade{position:absolute;inset:0;z-index:-1;pointer-events:none}
.vt-photo{width:100%;height:100%;object-fit:contain;scale:1.06}
.vt-shade{background:linear-gradient(#060606,transparent 18% 82%,#060606),radial-gradient(120% 90% at 50% 45%,rgba(0,0,0,.25),rgba(0,0,0,.72))}
.vt-grid{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;max-width:1080px;margin:0 auto}
.vt-slot{position:relative;display:flex;min-width:0}
.vt-slot.is-popular{margin-block:-14px;z-index:1}
.vt-lift{display:flex;flex:1;transition:scale .7s var(--ease),translate .7s var(--ease);animation:vt-in 1.1s var(--ease) var(--vt-d) backwards}
.vt-slot:hover{z-index:2}
.vt-card:after{content:'';position:absolute;inset:0;pointer-events:none;background:#000;opacity:0;transition:opacity .5s var(--ease)}
@media(hover:hover) and (min-width:721px){
.vt-slot:hover .vt-lift{scale:1.05;translate:0 -6px}
.vt-grid:has(.vt-slot:hover) .vt-slot:not(:hover) .vt-lift{scale:.97}
.vt-grid:has(.vt-slot:hover) .vt-slot:not(:hover) .vt-card:after{opacity:.3}}
.vt-card{position:relative;overflow:hidden;flex:1;display:flex;flex-direction:column;padding:30px 28px 14px;border-radius:26px;border:1px solid rgba(255,255,255,.16);background:linear-gradient(160deg,rgba(255,255,255,.13),rgba(255,255,255,.03) 45%,rgba(255,255,255,.07)),rgba(10,12,16,.5);backdrop-filter:blur(14px) saturate(150%);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 30px 70px -30px #000;transition:border-color .4s,box-shadow .4s}
.vt-slot:hover .vt-card{border-color:rgba(255,255,255,.34);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 44px 80px -30px #000}
.is-popular .vt-card{padding-block:44px 28px;border-color:rgba(255,255,255,.4)}
.vt-rim{position:absolute;inset:0;border-radius:inherit;padding:1.5px;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .5s;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.vt-rim i{position:absolute;inset:-60%;animation:vt-spin 7s linear infinite;background:conic-gradient(transparent 0 12%,#ffbe73 18%,transparent 26% 60%,#7fd6ff 68%,transparent 76%)}
.vt-slot:hover .vt-rim,.is-popular .vt-rim{opacity:1}
.vt-glare{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .4s;background:radial-gradient(260px circle at var(--x,50%) var(--y,0),rgba(255,255,255,.15),transparent 70%)}
@media(hover:hover){.vt-slot:hover .vt-glare{opacity:1}}
.vt-head,.vt-feats,.vt-cta{position:relative}
.vt-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
.vt-name{margin:0;font-size:26px;font-weight:600;letter-spacing:-.03em;line-height:1.2}
.vt-pop{padding:5px 11px;border-radius:999px;background:var(--cream);color:var(--ink);font-size:11px;font-weight:600}
.vt-desc{margin:10px 0 0;min-height:40px;font-size:13px;line-height:1.55;color:rgba(246,245,242,.64)}
.vt-from{margin:26px 0 4px;font-size:12px;color:rgba(246,245,242,.6)}
.vt-amount{margin:0;padding-bottom:24px;border-bottom:1px solid rgba(255,255,255,.16);font-size:clamp(34px,3.6vw,46px);font-weight:600;letter-spacing:-.03em;line-height:1.1}
.vt-price{display:inline-flex;align-items:baseline;font-variant-numeric:tabular-nums}
.vt-odo{display:inline-block;height:1.1em;overflow:clip;vertical-align:bottom}
.vt-odo-col{display:flex;flex-direction:column;transition:transform 1.1s var(--ease)}
.vt-odo-col>span{height:1.1em;line-height:1.1;text-align:center}
.vt-per{margin-left:6px;font-size:13px;font-weight:400;letter-spacing:0;color:rgba(246,245,242,.6)}
.vt-feats{list-style:none;display:grid;gap:8px;margin:18px -8px 28px;padding:0}
.vt-feat{display:flex;align-items:center;gap:12px;padding:8px;border-radius:12px;font-size:13px;line-height:1.4;transition:background .25s,translate .3s var(--ease);animation:vt-in .8s var(--ease) var(--vt-d) backwards}
.vt-feat:hover{background:rgba(255,255,255,.08);translate:4px 0}
.vt-check{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.1);transition:background .25s,color .25s,scale .25s}
.vt-feat:hover .vt-check,.is-popular .vt-check{background:var(--cream);color:var(--ink)}
.vt-feat:hover .vt-check{scale:1.12}
.vt-cta{display:flex;align-items:center;justify-content:center;gap:8px;width:calc(100% + 28px);min-height:52px;margin:auto -14px 0;border:1px solid rgba(255,255,255,.24);border-radius:999px;background:rgba(0,0,0,.4);color:var(--cream);font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:background .3s,color .3s,scale .2s}
.vt-cta svg{transition:translate .3s var(--ease)}
.is-selected .vt-cta,.vt-cta:hover:not(:disabled){background:var(--cream);color:var(--ink)}
.vt-cta:hover:not(:disabled) svg{translate:5px 0}
.vt-cta:active:not(:disabled){scale:.97}
.vt-cta:focus-visible{outline:2px solid var(--cream);outline-offset:3px}
.vt-cta:disabled{cursor:not-allowed;opacity:.7}
@keyframes vt-in{from{opacity:0;transform:translateY(28px)}}
@keyframes vt-spin{to{transform:rotate(1turn)}}
@media(max-width:1000px){.vt-grid{grid-template-columns:repeat(2,minmax(0,1fr));max-width:720px}.vt-slot:last-child{grid-column:1/-1;width:min(350px,100%);justify-self:center}.vt-slot.is-popular{margin-block:0}}
@media(max-width:720px){.vt-stage{padding-block:20px}.vt-grid{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:min(82vw,330px);gap:14px;margin-inline:-16px;padding:16px 9vw;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.vt-slot{scroll-snap-align:center}.vt-slot:last-child{grid-column:auto;width:auto;justify-self:stretch}}
.vt-still *{animation:none!important;transition:none!important}
`;
