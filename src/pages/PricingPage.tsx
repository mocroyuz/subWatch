import { useEffect, useMemo, useState, type CSSProperties, type PointerEvent } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import VitraPricing, { type VitraPlan } from "../components/VitraPricing";
import { useAuth } from "../context/AuthContext";
import { plans } from "../data/mock";
import { PAYMENTS_ENABLED } from "../lib/pro";

type PendingSubscription = {
  name: string;
  amount: number;
  currency: string;
  note: string;
  frequency: string;
  lastPaymentDate?: string | null;
  createdAt?: string;
};

function readPendingSubscription(userId?: string): PendingSubscription | null {
  if (!userId || typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem("subwatch.pending-subscription:" + userId);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PendingSubscription>;
    if (
      typeof value.name !== "string" ||
      typeof value.amount !== "number" ||
      typeof value.currency !== "string" ||
      typeof value.frequency !== "string"
    ) return null;
    return value as PendingSubscription;
  } catch {
    return null;
  }
}

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

// La lumière suit la souris via des variables CSS : aucun re-render React.
function trackPointer(event: PointerEvent<HTMLElement>) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  el.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

const pageStyles = `
.sw-grid {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18'%3E%3Crect x='3' y='3' width='12' height='12' rx='3' fill='white' fill-opacity='.14'/%3E%3C/svg%3E");
  -webkit-mask-image: radial-gradient(260px circle at var(--mx, 50%) var(--my, 90px), #000, transparent);
          mask-image: radial-gradient(260px circle at var(--mx, 50%) var(--my, 90px), #000, transparent);
}
.sw-rise { animation: sw-rise .7s cubic-bezier(.2,.8,.2,1) var(--d, 0ms) backwards; }
.sw-line { display: block; overflow: hidden; padding: 0 .1em .08em; }
.sw-line > span { display: block; animation: sw-line .9s cubic-bezier(.16,1,.3,1) var(--d, 0ms) backwards; }
.sw-shake { animation: sw-shake .4s ease; }
.sw-link { background: linear-gradient(currentColor, currentColor) left bottom / 0 1px no-repeat; transition: background-size .3s ease, color .2s ease; }
.sw-link:hover, .sw-link:focus-visible { background-size: 100% 1px; }
@keyframes sw-rise { from { opacity: 0; transform: translateY(16px); filter: blur(6px); } }
@keyframes sw-line { from { transform: translateY(115%); } }
@keyframes sw-shake { 25% { transform: translateX(-6px); } 50% { transform: translateX(5px); } 75% { transform: translateX(-2px); } }
@media (prefers-reduced-motion: reduce) {
  .sw-rise, .sw-line > span, .sw-shake { animation: none; }
  .sw-link { transition: none; }
}
`;

export function PricingPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState<PendingSubscription | null>(() => readPendingSubscription(user?.id));
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setPending(readPendingSubscription(user?.id));
  }, [user?.id]);

  async function handleLogout() {
    setSigningOut(true);
    setError("");
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de te déconnecter. Réessaie.");
      setSigningOut(false);
    }
  }

  const visiblePlans = useMemo(() => plans.filter((plan) => plan.id === "pro" || plan.id === "premium"), []);
  const vitraPlans: VitraPlan[] = [
    ...visiblePlans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      monthly: plan.price,
      features: plan.features,
      popular: Boolean(plan.highlighted),
    })),
    {
      id: "custom",
      name: "Custom",
      description: "A tailored setup with flexible features and pricing.",
      monthly: 6.99,
      startingAt: true,
      features: [
        "A plan tailored to your needs",
        "Choose the features you need",
        "Flexible configuration",
        "Personalised pricing",
      ],
    },
  ];

  return (
    <main onPointerMove={trackPointer} className="relative min-h-screen overflow-hidden bg-[#060606] text-white">
      <style>{pageStyles}</style>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.07),transparent_68%)]" />
      <div aria-hidden="true" className="sw-grid pointer-events-none absolute inset-x-0 top-0 h-[560px]" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-2 pt-10 sm:px-6 sm:pt-14">
        <header className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="sw-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.055] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
            <span className="relative flex size-1.5">
              <span className="absolute inset-0 rounded-full bg-white/70 motion-safe:animate-ping" />
              <span className="relative size-1.5 rounded-full bg-white/90" />
            </span>
            SUBWATCH PLANS
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.06em] sm:text-5xl md:text-[58px]">
            <span className="sw-line">
              <span style={delay(100)}>Every subscription.</span>
            </span>
            <span className="sw-line text-white/55">
              <span style={delay(220)}>Under control.</span>
            </span>
          </h1>
          <p style={delay(360)} className="sw-rise mt-5 max-w-xl text-sm leading-7 text-white/55 sm:text-[15px]">
            Choose the level of control that fits the way you manage your subscriptions.
          </p>

          {user && (
            <div style={delay(440)} className="sw-rise mt-7 inline-flex max-w-full items-center gap-3 rounded-full border border-white/15 bg-white/[0.065] py-1.5 pl-4 pr-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.24)] backdrop-blur-2xl transition-colors duration-300 hover:border-white/30">
              <span className="max-w-[220px] truncate text-xs text-white/70">{user.email}</span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={signingOut}
                className="group inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 text-[11px] font-semibold text-white transition duration-200 hover:border-red-400/40 hover:bg-red-400/15 hover:text-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white active:scale-95 disabled:pointer-events-none disabled:opacity-50"
              >
                <LogOut size={13} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5" />
                {signingOut ? "Signing out…" : "Log out"}
              </button>
            </div>
          )}
        </header>

        {pending && (
          <div style={delay(540)} className="sw-rise mx-auto mt-8 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.07] p-4 text-left text-sm text-white/80 shadow-[0_16px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl transition duration-300 hover:-translate-y-1 hover:border-white/35 hover:bg-white/[0.1] hover:shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
            <p>
              <span className="block text-xs text-white/50">Your first subscription</span>
              <span className="font-semibold text-white">{pending.name}</span>
            </p>
            <p className="text-lg font-semibold tabular-nums text-white">
              {new Intl.NumberFormat("fr-FR", { style: "currency", currency: pending.currency }).format(pending.amount)}
            </p>
          </div>
        )}
      </div>

      <div style={delay(620)} className="sw-rise relative z-10">
        <VitraPricing
          plans={vitraPlans}
          image="/banana-pricing.png"
          currency="€"
          ctaLabel="Coming soon"
          disabled={!PAYMENTS_ENABLED}
          className="subwatch-vitra-pricing"
        />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center gap-5 px-4 pb-10 pt-1 sm:px-6">
        {!PAYMENTS_ENABLED && (
          <p className="max-w-2xl text-center text-[11px] leading-5 text-white/40">
            Plan selection and online payment will be available when checkout is connected.
          </p>
        )}
        {error && (
          <p role="alert" className="sw-shake rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        )}
        <footer className="flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-[10px] text-white/40">
          <a className="sw-link py-1 hover:text-white/90" href="/sales-terms">Terms of Sale</a>
          <a className="sw-link py-1 hover:text-white/90" href="/cancel-subscription">Cancel your contract</a>
          <a className="sw-link py-1 hover:text-white/90" href="/withdraw">Withdraw from contract</a>
        </footer>
      </div>
    </main>
  );
}
