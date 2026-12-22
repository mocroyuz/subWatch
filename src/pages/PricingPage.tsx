import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { plans } from "../data/mock";
import { formatCurrency } from "../lib/format";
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
    const raw = window.sessionStorage.getItem(`subwatch.pending-subscription:${userId}`);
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

  // The pricing page intentionally presents the two core plans only.
  const visiblePlans = plans.filter((plan) => plan.id === "free" || plan.id === "pro");

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-[#050505] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-[43%] h-[560px] w-[min(900px,110vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f5d247]/[0.075] blur-[110px]" />
        <img
          src="/banana-pricing.png"
          alt=""
          className="absolute left-1/2 top-[43%] z-0 h-[min(72vw,650px)] w-[min(92vw,1050px)] -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.2] blur-[1px]"
        />
      </div>

      <section className="relative z-10 mx-auto flex min-h-[calc(100vh-1px)] w-full max-w-6xl flex-col justify-center px-4 py-16 sm:px-6 lg:py-20">
        <header className="mx-auto mb-12 max-w-2xl text-center">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#f5d247]">SUBWATCH MEMBERSHIP</p>
          <h1 className="text-4xl font-semibold tracking-[-0.055em] sm:text-5xl">Choose your plan.</h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-white/55 sm:text-[15px]">
            Everything you need to stay on top of your subscriptions.
          </p>
          {user && (
            <div className="mt-6 inline-flex max-w-full items-center gap-3 rounded-full border border-white/10 bg-white/[0.045] py-1.5 pl-4 pr-1.5">
              <span className="max-w-[220px] truncate text-xs text-white/65">{user.email}</span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={signingOut}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[11px] font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-50"
              >
                <LogOut size={13} aria-hidden="true" />
                {signingOut ? "Signing out…" : "Log out"}
              </button>
            </div>
          )}
        </header>

        {pending && (
          <div className="mx-auto mb-7 w-full max-w-4xl rounded-2xl border border-[#f5d247]/20 bg-[#f5d247]/[0.07] p-4 text-sm text-white/80 backdrop-blur-xl">
            <span className="font-semibold text-[#f5d247]">Your first subscription:</span> {pending.name} · {new Intl.NumberFormat("fr-FR", { style: "currency", currency: pending.currency }).format(pending.amount)}
          </div>
        )}

        <div className="mx-auto grid w-full max-w-4xl items-stretch gap-4 md:grid-cols-2 md:gap-5">
          {visiblePlans.map((plan) => (
            <article
              key={plan.id}
              className={`relative flex min-w-0 flex-col overflow-hidden rounded-[26px] border p-6 shadow-[0_24px_90px_rgba(0,0,0,0.28)] backdrop-blur-2xl sm:p-8 ${
                plan.highlighted
                  ? "border-[#f5d247]/45 bg-[#f5d247]/[0.105]"
                  : "border-white/[0.13] bg-white/[0.055]"
              }`}
            >
              {plan.highlighted && (
                <span className="absolute right-6 top-6 rounded-full border border-[#f5d247]/30 bg-[#f5d247]/10 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#f5d247]">
                  Recommended
                </span>
              )}
              <div className="text-xs font-medium text-white/55">{plan.id === "free" ? "A simple start" : "More control, less waste"}</div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight">{plan.name}</h2>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="text-4xl font-semibold tracking-[-0.055em] tabular-nums">{formatCurrency(plan.price).replace(/\.00$/, "")}</span>
                <span className="text-xs text-white/45">/ month</span>
              </p>
              <p className="mt-3 min-h-10 text-[13px] leading-6 text-white/55">{plan.description}</p>

              <button
                type="button"
                disabled={!PAYMENTS_ENABLED}
                className={`mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-45 ${
                  plan.highlighted
                    ? "bg-[#f5d247] text-[#111] hover:bg-[#ffe16b]"
                    : "border border-white/15 bg-white/[0.07] text-white hover:bg-white/[0.12]"
                }`}
                title={!PAYMENTS_ENABLED ? "Stripe checkout has not been connected yet." : `Choose ${plan.name}`}
              >
                {PAYMENTS_ENABLED ? (plan.price === 0 ? "Get started" : `Choose ${plan.name}`) : "Payment coming soon"}
                <ArrowRight size={14} aria-hidden="true" />
              </button>

              <div className="my-7 h-px bg-white/10" />
              <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.19em] text-white/40">What's included</p>
              <ul className="grid gap-3.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-[12px] leading-5 text-white/75">
                    <span className={`mt-0.5 grid size-[17px] shrink-0 place-items-center rounded-full ${
                      plan.highlighted ? "bg-[#f5d247]/15 text-[#f5d247]" : "bg-white/10 text-white/75"
                    }`}>
                      <Check size={11} strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        {!PAYMENTS_ENABLED && (
          <p className="mx-auto mt-6 max-w-2xl text-center text-[11px] leading-5 text-white/35">
            Plan selection and online payment will be available when checkout is connected.
          </p>
        )}
        {error && <p role="alert" className="mx-auto mt-5 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}

        <footer className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[10px] text-white/35">
          <a className="transition-colors hover:text-white/70" href="/sales-terms">Terms of Sale</a>
          <a className="transition-colors hover:text-white/70" href="/cancel-subscription">Cancel your contract</a>
          <a className="transition-colors hover:text-white/70" href="/withdraw">Withdraw from contract</a>
        </footer>
      </section>
    </div>
  );
}
