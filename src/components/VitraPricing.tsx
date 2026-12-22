import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ArrowRight, Check } from "lucide-react";

export type VitraPlan = {
  id: string;
  name: string;
  monthly: number;
  yearly: number;
  features: string[];
  popular?: boolean;
  startingAt?: boolean;
};

type Billing = "monthly" | "yearly";

type Props = {
  plans: VitraPlan[];
  image: string;
  currency?: string;
  ctaLabel?: string;
  onSelect?: (plan: VitraPlan, billing: Billing) => void;
  className?: string;
  water?: boolean;
};

const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const ease = [0.16, 1, 0.3, 1] as const;

function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    setFine(mq.matches);
    const update = () => setFine(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return fine;
}

function Odometer({ value, live, currency }: { value: number; live: boolean; currency: string }) {
  if (value === 0) return <span className="vt-price">Free</span>;
  const chars = (live ? value : 0).toFixed(2).split("");
  let wheel = 0;
  return (
    <span className="vt-price" aria-hidden="true">
      <span>{currency}</span>
      {chars.map((char, index) => {
        if (char === ".") return <span key={index}>.</span>;
        const delay = 0.06 * wheel++;
        return (
          <span key={index} className="vt-odo">
            <span className="vt-odo-col" style={{ transform: "translateY(" + (-Number(char) * 10) + "%)", transitionDelay: delay + "s" }}>
              {digits.map((digit) => <span key={digit}>{digit}</span>)}
            </span>
          </span>
        );
      })}
      <span className="vt-per">/m</span>
    </span>
  );
}

type Ripple = { id: number; x: number; y: number; scale: number };

function CtaButton({ label, planName, selected, index, reduce, onConfirm }: {
  label: string;
  planName: string;
  selected: boolean;
  index: number;
  reduce: boolean;
  onConfirm: () => void;
}) {
  const body = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<"idle" | "busy" | "done">("idle");
  const [pressed, setPressed] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const lx = useSpring(0, { stiffness: 220, damping: 26 });
  const ly = useSpring(0, { stiffness: 220, damping: 26 });

  useEffect(() => {
    if (phase === "idle") return;
    const timeout = window.setTimeout(() => {
      if (phase === "busy") {
        onConfirm();
        setPhase("done");
      } else {
        setPhase("idle");
      }
    }, phase === "busy" ? (reduce ? 200 : 750) : 1800);
    return () => window.clearTimeout(timeout);
  }, [phase, onConfirm, reduce]);

  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    lx.set(((event.clientX - rect.left) / rect.width - 0.5) * 10);
    ly.set(((event.clientY - rect.top) / rect.height - 0.5) * 6);
  };

  const release = () => {
    setPressed(false);
    lx.set(0);
    ly.set(0);
  };

  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    setPressed(true);
    if (reduce || phase !== "idle" || !body.current) return;
    const rect = body.current.getBoundingClientRect();
    setRipples((items) => [...items, {
      id: event.timeStamp,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      scale: (rect.width / 40) * 2.4,
    }]);
  };

  return (
    <button
      type="button"
      className={"vt-cta vt-in-up" + (selected ? " is-on" : "") + " is-" + phase}
      style={{ "--vt-d": (1.2 + index * 0.1) + "s" } as CSSProperties}
      aria-busy={phase === "busy"}
      aria-disabled={phase !== "idle"}
      onPointerMove={move}
      onPointerDown={down}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={release}
      onPointerCancel={release}
      onClick={() => { if (phase === "idle") setPhase("busy"); }}
    >
      <motion.span
        ref={body}
        className="vt-cta-body"
        aria-hidden="true"
        style={{ x: lx, y: ly }}
        animate={{ scale: pressed && !reduce ? 0.965 : 1 }}
        transition={pressed ? { duration: 0.18, ease: "easeOut" } : { type: "spring", stiffness: 420, damping: 20 }}
      >
        <span className="vt-cta-fill" />
        <span className="vt-cta-shine" />
        {ripples.map((ripple) => (
          <motion.span
            key={ripple.id}
            className="vt-ripple"
            style={{ left: ripple.x, top: ripple.y }}
            initial={{ scale: 0, opacity: 0.55 }}
            animate={{ scale: ripple.scale, opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.25, 1, 0.5, 1] }}
            onAnimationComplete={() => setRipples((items) => items.filter((item) => item.id !== ripple.id))}
          />
        ))}
        <span className="vt-labels vt-labels-light"><span>{label}</span><span>{label}</span></span>
        <span className="vt-labels vt-labels-dark"><span>{label}</span><span>{label}</span></span>
        <span className="vt-chip">
          <span className="vt-chip-bg" />
          <span className="vt-arrows"><ArrowRight size={14} /><ArrowRight size={14} /></span>
        </span>
        <span className="vt-spin" />
        <span className="vt-done"><Check size={14} /> Plan selected</span>
      </motion.span>
      <span className="vt-sr">{phase === "busy" ? "Selecting the " + planName : label + " with the " + planName}</span>
    </button>
  );
}

function PlanCard({ plan, index, yearly, live, selected, currency, ctaLabel, reduce, fine, filterId, sweep, onSelect }: {
  plan: VitraPlan;
  index: number;
  yearly: boolean;
  live: boolean;
  selected: boolean;
  currency: string;
  ctaLabel: string;
  reduce: boolean;
  fine: boolean;
  filterId: string | null;
  sweep: number;
  onSelect: (id: string) => void;
}) {
  const rx = useSpring(0, { stiffness: 120, damping: 20 });
  const ry = useSpring(0, { stiffness: 120, damping: 20 });
  const gx = useSpring(0, { stiffness: 260, damping: 30 });
  const gy = useSpring(0, { stiffness: 260, damping: 30 });
  const [glare, setGlare] = useState(false);
  const confirm = useCallback(() => onSelect(plan.id), [onSelect, plan.id]);
  const amount = yearly ? plan.yearly : plan.monthly;
  const money = (value: number) => currency + value.toFixed(2);
  const meta = plan.startingAt ? "Custom pricing" : plan.monthly === 0 ? "Free forever" : yearly ? money(plan.yearly * 12) + " billed yearly" : "Billed monthly";
  const spoken = plan.startingAt ? "Starting at " + money(amount) + " per month" : plan.monthly === 0 ? "Free" : money(amount) + " per month";
  const delay = (seconds: number) => ({ "--vt-d": seconds + "s" }) as CSSProperties;

  const move = (event: ReactPointerEvent<HTMLElement>) => {
    if (!fine || reduce) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    ry.set((px - 0.5) * 11);
    rx.set((0.5 - py) * 9);
    gx.set(event.clientX - rect.left);
    gy.set(event.clientY - rect.top);
    setGlare(true);
  };

  const leave = () => {
    rx.set(0);
    ry.set(0);
    setGlare(false);
  };

  return (
    <article
      className={"vt-slot" + (plan.popular ? " is-popular" : "") + (selected ? " is-selected" : "")}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      <div className="vt-lift" style={delay(0.3 + index * 0.13)}>
        <motion.div className="vt-card" style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100, backdropFilter: filterId ? "url(#" + filterId + ") brightness(1.04)" : undefined }}>
          <div className="vt-rim" aria-hidden="true"><i /></div>
          <div className="vt-sheen" aria-hidden="true" />
          <motion.div className="vt-glare" aria-hidden="true" style={{ x: gx, y: gy }} animate={{ opacity: glare ? 1 : 0 }} transition={{ duration: glare ? 0.45 : 0.7, ease }} />
          {sweep > 0 && !reduce && <div key={sweep} className="vt-sweep" aria-hidden="true" style={{ animationDelay: index * 0.09 + "s" }} />}
          {plan.popular && <span className="vt-pop vt-in-pop" style={delay(1.25)}>Popular</span>}
          <header className="vt-head">
            <h3 className="vt-amount">
              {plan.startingAt && <span className="vt-starting">À partir de</span>}
              <Odometer value={amount} live={live} currency={currency} />
              <span className="vt-sr">{spoken}</span>
            </h3>
            <p className="vt-name vt-in-up" style={delay(0.85 + index * 0.06)}>{plan.name}</p>
            <p className="vt-meta vt-in-up" style={delay(0.91 + index * 0.06)}><span key={meta}>{meta}</span></p>
          </header>
          <hr className="vt-rule" style={delay(0.85 + index * 0.12)} />
          <ul className="vt-feats">
            {plan.features.map((feature, featureIndex) => (
              <li className="vt-feat" key={feature} style={delay(0.9 + (index * plan.features.length + featureIndex) * 0.035)}>
                <span className="vt-feat-ic"><Check size={12} strokeWidth={2.2} /></span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
          <CtaButton label={ctaLabel} planName={plan.name} selected={selected} index={index} reduce={reduce} onConfirm={confirm} />
        </motion.div>
      </div>
    </article>
  );
}

export default function VitraPricing({ plans, image, currency = "€", ctaLabel = "Get Started", onSelect, className = "", water = true }: Props) {
  const reduce = useReducedMotion() ?? false;
  const fine = useFinePointer();
  const [yearly, setYearly] = useState(false);
  const [live, setLive] = useState(false);
  const [selected, setSelected] = useState(plans.find((plan) => plan.popular)?.id ?? plans[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [sweep, setSweep] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const filterId = "vt-water-" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 40, damping: 18 });
  const sy = useSpring(py, { stiffness: 40, damping: 18 });
  const save = Math.max(0, ...plans.filter((plan) => plan.monthly > 0).map((plan) => Math.round((1 - plan.yearly / plan.monthly) * 100)));

  useLayoutEffect(() => {
    const element = grid.current;
    if (!element || element.scrollWidth <= element.clientWidth) return;
    const index = Math.max(0, plans.findIndex((plan) => plan.popular));
    const card = element.children[index] as HTMLElement | undefined;
    if (card) element.scrollLeft = card.offsetLeft - (element.clientWidth - card.offsetWidth) / 2;
  }, [plans]);

  useEffect(() => {
    if (reduce) {
      setLive(true);
      return;
    }
    const timeout = window.setTimeout(() => setLive(true), 800);
    return () => window.clearTimeout(timeout);
  }, [reduce]);

  const lean = (event: ReactPointerEvent<HTMLElement>) => {
    if (!fine || reduce) return;
    const rect = event.currentTarget.getBoundingClientRect();
    px.set(((event.clientX - rect.left) / rect.width - 0.5) * -34);
    py.set(((event.clientY - rect.top) / rect.height - 0.5) * -20);
  };

  const toggle = () => {
    const next = !yearly;
    setYearly(next);
    setSweep((value) => value + 1);
    setMessage(next ? (save > 0 ? "Billed yearly. You save " + save + " percent." : "Yearly billing preview.") : "Billed monthly.");
  };

  const choose = useCallback((id: string) => {
    setSelected(id);
    const plan = plans.find((item) => item.id === id);
    if (!plan) return;
    setMessage(plan.name + " selected.");
    onSelect?.(plan, yearly ? "yearly" : "monthly");
  }, [plans, onSelect, yearly]);

  return (
    <section className={"vt-stage" + (reduce ? " vt-still" : "") + " " + className} aria-label="Pricing" onPointerMove={lean}>
      <style>{vitraCss}</style>
      <div className="vt-photo" aria-hidden="true">
        <div className="vt-drift">
          <motion.img className="vt-photo-img" src={image} alt="" style={{ x: sx, y: sy }} draggable={false} />
        </div>
      </div>
      <div className="vt-shade" aria-hidden="true" />
      {water && (
        <svg className="vt-defs" aria-hidden="true" width="0" height="0">
          <filter id={filterId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.011" numOctaves={2} seed={7} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={46} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feGaussianBlur in="d" stdDeviation={7} result="b" />
            <feColorMatrix in="b" type="saturate" values="1.45" />
          </filter>
        </svg>
      )}
      <div className="vt-stage-content">
        <div ref={grid} className="vt-grid">
          {plans.map((plan, index) => (
            <PlanCard key={plan.id} plan={plan} index={index} yearly={yearly} live={live} selected={selected === plan.id} currency={currency} ctaLabel={ctaLabel} reduce={reduce} fine={fine} filterId={water ? filterId : null} sweep={sweep} onSelect={choose} />
          ))}
        </div>
        <div className="vt-billing-row vt-in-up" style={{ "--vt-d": "1.45s" } as CSSProperties}>
          <button type="button" role="switch" aria-checked={yearly} className={"vt-billing" + (yearly ? " is-on" : "")} onClick={toggle}>
            <span className="vt-switch" aria-hidden="true"><span className="vt-switch-on" /><span className="vt-knob"><i><b /></i></span></span>
            <span>Billed Yearly</span>
            {save > 0 && <span className="vt-save" aria-hidden={!yearly}>Save {save}%</span>}
          </button>
        </div>
      </div>
      <p className="vt-sr" aria-live="polite">{message}</p>
    </section>
  );
}

const vitraCss = [
".vt-stage{--vt-cream:#f6f5f2;--vt-ink:#0d0d0d;--vt-amber:#ffbe73;--vt-cyan:#7fd6ff;--vt-ease:cubic-bezier(.22,1,.36,1);--vt-expo:cubic-bezier(.16,1,.3,1);--vt-spring:cubic-bezier(.34,1.56,.64,1);position:relative;isolation:isolate;min-height:650px;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:clamp(28px,5vh,56px) 16px;background:#060606;color:rgba(246,245,242,.92);font:400 14px/1.45 Inter,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;color-scheme:dark;overflow:hidden}",
".vt-stage *,.vt-stage *:before,.vt-stage *:after{box-sizing:border-box}.vt-stage button{font:inherit;color:inherit}.vt-sr{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}",
".vt-defs{position:absolute;width:0;height:0}.vt-photo{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none;animation:vt-fade 1.6s ease-out both}.vt-drift{position:absolute;inset:-3%;animation:vt-drift 16s ease-in-out infinite alternate}.vt-photo-img{width:100%;height:100%;object-fit:contain;display:block;scale:1.04;user-select:none}.vt-shade{position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(120% 90% at 50% 45%,rgba(0,0,0,.2),rgba(0,0,0,.64)),linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,.12) 45%,rgba(0,0,0,.52))}@keyframes vt-fade{from{opacity:0}}@keyframes vt-drift{to{transform:translate(-18px,12px) scale(1.04)}}",
".vt-stage-content{position:relative;z-index:2;width:100%;max-width:1100px}.vt-grid{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,330px));justify-content:center;gap:18px;width:100%}.vt-slot{position:relative;display:flex;min-width:0}.vt-lift{display:flex;flex:1;animation:vt-lift 1.6s var(--vt-expo) var(--vt-d) both;transform-origin:50% 100%}.vt-in-up{animation:vt-up .9s var(--vt-expo) var(--vt-d) both}.vt-in-pop{animation:vt-pop .8s var(--vt-spring) var(--vt-d) both}@keyframes vt-lift{from{transform:translateY(60px) scale(.98);opacity:0}}@keyframes vt-up{from{transform:translateY(16px);opacity:0}}@keyframes vt-pop{from{transform:scale(.6);opacity:0}}",
".vt-card{position:relative;flex:1;display:flex;flex-direction:column;min-height:540px;border-radius:26px;border:1px solid rgba(255,255,255,.22);background:linear-gradient(150deg,rgba(255,255,255,.2),rgba(255,255,255,.06) 34%,rgba(255,255,255,.02) 62%,rgba(255,255,255,.12)),rgba(10,12,16,.34);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.45),inset -1px -1px 0 rgba(255,255,255,.14),inset 0 0 0 1px rgba(255,255,255,.06),inset 0 18px 40px -18px rgba(255,255,255,.2),inset 0 -30px 60px -30px rgba(255,255,255,.1),0 30px 70px -28px rgba(0,0,0,.75);text-shadow:0 1px 14px rgba(0,0,0,.35);overflow:hidden;animation:vt-fade 1.6s var(--vt-expo) var(--vt-d) both}",
".vt-rim{position:absolute;inset:0;z-index:3;border-radius:inherit;padding:1px;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);overflow:hidden;pointer-events:none;opacity:.5;transition:opacity .7s var(--vt-ease)}.vt-rim i{position:absolute;inset:-60%;animation:vt-spin 10s linear infinite;background:conic-gradient(from 0deg,transparent 0 6%,var(--vt-amber) 11%,transparent 17%,transparent 30%,rgba(255,255,255,.95) 36%,transparent 42%,transparent 55%,var(--vt-cyan) 61%,transparent 67%,transparent 80%,rgba(255,255,255,.7) 86%,transparent 92%)}.vt-slot:nth-child(2) .vt-rim i{animation-duration:8s;animation-direction:reverse}.vt-slot.is-selected .vt-rim,.vt-slot:hover .vt-rim{opacity:1}@keyframes vt-spin{to{transform:rotate(1turn)}}",
".vt-slot.is-popular{margin-block:-12px;z-index:1}.vt-slot.is-popular .vt-head{padding-top:88px}.vt-slot.is-popular .vt-card{border-color:rgba(255,255,255,.3);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 0 30px rgba(255,255,255,.04),0 40px 90px -30px rgba(0,0,0,.95),0 0 55px -20px rgba(255,255,255,.12)}.vt-slot.is-popular .vt-rim{padding:1.5px;opacity:1}.vt-slot.is-popular .vt-rim:before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.85),rgba(255,255,255,.25) 30%,rgba(255,255,255,.12) 70%,rgba(255,255,255,.5))}",
".vt-sheen{position:absolute;inset:0;pointer-events:none;background:radial-gradient(70% 34% at 18% 0%,rgba(255,255,255,.34),transparent 70%),radial-gradient(60% 22% at 90% 100%,rgba(255,255,255,.14),transparent 70%),linear-gradient(115deg,transparent 38%,rgba(255,255,255,.07) 46%,transparent 54%)}.vt-glare{position:absolute;left:0;top:0;width:460px;height:460px;margin:-230px 0 0 -230px;border-radius:50%;pointer-events:none;opacity:0;background:radial-gradient(circle,rgba(255,255,255,.14),rgba(255,255,255,.04) 35%,transparent 62%)}",
".vt-sweep{position:absolute;top:-10%;bottom:-10%;left:0;width:70%;pointer-events:none;background:linear-gradient(100deg,transparent 20%,rgba(255,255,255,.08) 42%,rgba(255,255,255,.2) 50%,rgba(255,255,255,.08) 58%,transparent 80%);animation:vt-sweep 1.15s cubic-bezier(.65,0,.35,1) both}@keyframes vt-sweep{from{transform:translateX(-170%)}to{transform:translateX(170%)}}.vt-head,.vt-rule,.vt-feats,.vt-cta,.vt-pop{position:relative;z-index:2}.vt-pop{position:absolute;top:22px;right:22px;padding:5px 11px;border-radius:999px;font-size:11px;font-weight:500;letter-spacing:.02em;color:var(--vt-cream);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16)}.vt-head{padding:72px 32px 0}.vt-starting{display:block;margin-bottom:8px;font-size:12px;font-weight:400;letter-spacing:0;color:rgba(246,245,242,.68)}.vt-amount{margin:0;font-size:clamp(32px,3.1vw,42px);font-weight:600;line-height:1.1;letter-spacing:-.01em;color:var(--vt-cream)}.vt-name{margin:8px 0 0;font-size:14px;color:rgba(246,245,242,.82)}.vt-meta{margin:2px 0 0;height:1.5em;overflow:clip;font-size:12px;color:rgba(246,245,242,.66);text-shadow:none}.vt-meta span{display:block;animation:vt-rise .6s var(--vt-ease) both}@keyframes vt-rise{from{transform:translateY(100%);opacity:0}}",
".vt-rule{margin:24px 32px 30px;height:1px;border:0;background:linear-gradient(90deg,rgba(255,255,255,.3),rgba(255,255,255,.12));transform-origin:0 50%;animation:vt-draw 1.2s var(--vt-expo) var(--vt-d) both}@keyframes vt-draw{from{transform:scaleX(0)}}.vt-feats{list-style:none;margin:0 0 44px;padding:0 32px;display:grid;gap:17px}.vt-feat{display:flex;align-items:center;gap:16px;font-size:12.5px;color:rgba(246,245,242,.94);animation:vt-feat .85s var(--vt-expo) var(--vt-d) both}@keyframes vt-feat{from{transform:translateX(-16px);opacity:0}}.vt-feat-ic{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;color:var(--vt-cream);background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08);animation:vt-ic .8s cubic-bezier(.34,2.2,.64,1) calc(var(--vt-d) + .05s) both}@keyframes vt-ic{from{transform:scale(0) rotate(-90deg)}}",
".vt-price{display:inline-flex;align-items:baseline;font-variant-numeric:tabular-nums;text-shadow:none}.vt-odo{display:inline-block;height:1.1em;overflow:clip;vertical-align:bottom}.vt-odo-col{display:flex;flex-direction:column;transition:transform 1.15s var(--vt-expo)}.vt-odo-col>span{display:block;height:1.1em;line-height:1.1;text-align:center}.vt-per{margin-left:.04em}",
".vt-cta{position:relative;display:block;margin:auto 10px 10px;height:54px;padding:0;border:0;border-radius:999px;background:none;cursor:pointer;touch-action:manipulation;font-size:13px;font-weight:500;letter-spacing:.01em;-webkit-tap-highlight-color:transparent}.vt-cta[aria-disabled=true]{cursor:default}.vt-cta:focus{outline:0}.vt-cta:focus-visible .vt-cta-body{outline:2px solid var(--vt-cream);outline-offset:4px}.vt-cta-body{position:absolute;inset:0;display:block;overflow:hidden;border-radius:inherit;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.02) 60%),rgba(0,0,0,.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),inset 0 -1px 0 rgba(0,0,0,.45),0 10px 24px -12px rgba(0,0,0,.9)}.vt-cta-body:after{content:'';position:absolute;inset:0;z-index:6;border-radius:inherit;padding:1px;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,.1) 50%,rgba(255,255,255,.26));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);opacity:.6;transition:opacity .4s var(--vt-ease)}",
".vt-cta-fill{position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,#fff,#eeede8 70%,#e2e0da);box-shadow:inset 0 -2px 6px rgba(0,0,0,.08),inset 0 1px 0 #fff;transform:translateY(102%);transition:transform .7s var(--vt-ease)}.vt-cta.is-on .vt-cta-fill,.vt-cta.is-busy .vt-cta-fill,.vt-cta.is-done .vt-cta-fill{transform:none}.vt-cta-shine{position:absolute;top:0;bottom:0;left:0;width:45%;z-index:2;pointer-events:none;background:linear-gradient(100deg,transparent,rgba(255,255,255,.22) 50%,transparent);transform:translateX(-160%) skewX(-18deg)}.vt-cta:hover .vt-cta-shine{animation:vt-shine .95s var(--vt-ease)}@keyframes vt-shine{to{transform:translateX(330%) skewX(-18deg)}}",
".vt-labels{position:absolute;left:0;right:0;top:50%;z-index:3;height:1.6em;margin-top:-.8em;line-height:1.6em;display:grid;overflow:clip;transition:opacity .4s var(--vt-ease),transform .55s var(--vt-ease)}.vt-labels>span{grid-area:1/1;place-self:center;transition:transform .55s var(--vt-ease)}.vt-labels>span+span{transform:translateY(110%)}.vt-cta:hover .vt-labels>span:first-child{transform:translateY(-110%)}.vt-cta:hover .vt-labels>span+span{transform:none}.vt-labels-light{color:var(--vt-cream)}.vt-labels-dark{color:var(--vt-ink);opacity:0}.vt-cta.is-on .vt-labels-light{opacity:0}.vt-cta.is-on .vt-labels-dark{opacity:1}",
".vt-chip{position:absolute;top:6px;bottom:6px;right:6px;z-index:4;aspect-ratio:1;display:grid;place-items:center;border-radius:50%;overflow:hidden;transition:opacity .35s var(--vt-ease),transform .5s var(--vt-spring)}.vt-chip-bg{position:absolute;inset:0;border-radius:inherit;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14)}.vt-chip-bg:after{content:'';position:absolute;inset:-1px;border-radius:inherit;background:var(--vt-cream);transform:scale(0);transition:transform .5s var(--vt-spring)}.vt-cta:hover .vt-chip-bg:after{transform:none}.vt-arrows{position:relative;width:14px;height:14px}.vt-arrows svg{position:absolute;inset:0;transition:transform .5s var(--vt-ease)}.vt-arrows svg:first-child{color:var(--vt-cream)}.vt-arrows svg+svg{color:var(--vt-ink);transform:translateX(-190%)}.vt-cta:hover .vt-arrows svg:first-child{transform:translateX(190%)}.vt-cta:hover .vt-arrows svg+svg{transform:none}",
".vt-spin{position:absolute;left:50%;top:50%;z-index:5;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:2px solid rgba(13,13,13,.15);border-top-color:var(--vt-ink);opacity:0;transition:opacity .3s var(--vt-ease)}.vt-cta.is-busy .vt-spin{opacity:1;animation:vt-spin .7s linear infinite}.vt-done{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;gap:8px;color:var(--vt-ink);opacity:0;transform:translateY(100%);transition:opacity .45s var(--vt-ease),transform .55s var(--vt-spring)}.vt-cta.is-done .vt-done{opacity:1;transform:none}.vt-cta.is-busy .vt-labels,.vt-cta.is-done .vt-labels{opacity:0!important;transform:translateY(-100%)}.vt-cta.is-busy .vt-chip,.vt-cta.is-done .vt-chip{opacity:0;transform:scale(.5)}.vt-ripple{position:absolute;z-index:2;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;pointer-events:none;background:rgba(150,150,150,.4)}",
".vt-billing-row{position:relative;z-index:2;margin-top:clamp(24px,4vh,40px);display:flex;justify-content:center}.vt-billing{display:inline-flex;align-items:center;gap:16px;padding:8px 12px;border:0;border-radius:999px;background:none;cursor:pointer;font-size:18px;font-weight:300;color:rgba(246,245,242,.78)}.vt-billing:focus{outline:0}.vt-billing:focus-visible{outline:2px solid var(--vt-cream);outline-offset:4px}.vt-switch{position:relative;flex:none;width:46px;height:26px;border-radius:999px;border:1px solid rgba(255,255,255,.34);background:rgba(255,255,255,.06)}.vt-switch-on{position:absolute;inset:-1px;border-radius:inherit;background:var(--vt-cream);opacity:0;transition:opacity .35s var(--vt-ease)}.vt-knob{position:absolute;top:3px;left:3px;width:18px;height:18px;transition:transform .55s var(--vt-spring)}.vt-knob i{position:relative;display:block;width:100%;height:100%;border-radius:50%;background:var(--vt-cream)}.vt-knob i:before{content:'';position:absolute;inset:0;border-radius:50%;background:var(--vt-ink);opacity:0;transition:opacity .3s var(--vt-ease)}.vt-knob b{position:absolute;inset:6px;border-radius:50%;background:var(--vt-cream);opacity:0}.vt-billing.is-on .vt-switch-on{opacity:1}.vt-billing.is-on .vt-knob{transform:translateX(20px)}.vt-billing.is-on .vt-knob i:before,.vt-billing.is-on .vt-knob b{opacity:1}.vt-save{padding:4px 10px;border-radius:999px;font-size:11px;font-weight:500;color:var(--vt-amber);background:rgba(255,190,115,.1);border:1px solid rgba(255,190,115,.28);opacity:0;transform:translateX(-10px) scale(.85);transition:opacity .4s var(--vt-ease),transform .6s var(--vt-spring)}.vt-billing.is-on .vt-save{opacity:1;transform:none}",
"@media(max-width:900px){.vt-stage-content{max-width:720px}.vt-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.vt-slot:last-child{grid-column:1/-1;width:min(330px,100%);justify-self:center}.vt-head{padding-inline:24px}.vt-rule{margin-inline:24px}.vt-feats{padding-inline:24px;gap:15px}.vt-feat{gap:12px;font-size:12px}}",
"@media(max-width:720px){.vt-stage{justify-content:flex-start;padding-top:32px}.vt-grid{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:min(82vw,330px);justify-content:start;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;padding:28px calc((100vw - min(82vw,330px))/2);margin-inline:-16px;width:100vw;scrollbar-width:none}.vt-grid::-webkit-scrollbar{display:none}.vt-slot{scroll-snap-align:center}.vt-slot:last-child{grid-column:auto;width:auto;justify-self:stretch}.vt-card{min-height:520px}.vt-slot.is-popular{margin-block:0}.vt-slot.is-popular .vt-head{padding-top:72px}.vt-billing{font-size:16px}}",
".vt-still *,.vt-still *:before,.vt-still *:after{animation:none!important;transition-duration:.01ms!important}@media(prefers-contrast:more){.vt-card{border-color:rgba(255,255,255,.5);background:rgba(10,10,10,.88)}.vt-feat,.vt-meta,.vt-billing{color:var(--vt-cream)}}@media(forced-colors:active){.vt-card{border:1px solid CanvasText}.vt-cta,.vt-switch{border:1px solid ButtonText}}"
].join("\n");