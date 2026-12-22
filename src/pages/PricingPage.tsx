import { useEffect, useMemo, useState } from "react";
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
      // No annual discount is configured in SubWatch's current pricing data.
      yearly: plan.price,
      features: plan.features,
      popular: Boolean(plan.highlighted),
    })),
    {
      id: "custom",
      name: "Custom",
      description: "A tailored setup with flexible features and pricing.",
      monthly: 6.99,
      yearly: 6.99,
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
    <main className="relative min-h-screen overflow-hidden bg-[#060606] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.07),transparent_68%)]" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-2 pt-10 sm:px-6 sm:pt-14">
        <header className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.055] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
            <span className="size-1.5 rounded-full bg-white/80" />
            SUBWATCH PLANS
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.06em] sm:text-5xl md:text-[58px]">
            Every subscription.
            <span className="mt-1 block text-white/65">Under control.</span>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-white/55 sm:text-[15px]">
            Choose the level of control that fits the way you manage your subscriptions.
          </p>

          {user && (
            <div className="mt-7 inline-flex max-w-full items-center gap-3 rounded-full border border-white/15 bg-white/[0.065] py-1.5 pl-4 pr-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.24)] backdrop-blur-2xl">
              <span className="max-w-[220px] truncate text-xs text-white/70">{user.email}</span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={signingOut}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 text-[11px] font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-50"
              >
                <LogOut size={13} aria-hidden="true" />
                {signingOut ? "Signing out…" : "Log out"}
              </button>
            </div>
          )}
        </header>

        {pending && (
          <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-white/15 bg-white/[0.07] p-4 text-left text-sm text-white/80 shadow-[0_16px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl">
            <span className="font-semibold text-white">Your first subscription:</span>{" "}
            {pending.name} ·{" "}
            {new Intl.NumberFormat("fr-FR", { style: "currency", currency: pending.currency }).format(pending.amount)}
          </div>
        )}
      </div>

      <VitraPricing
        plans={vitraPlans}
        image="/banana-pricing.png"
        currency="€"
        ctaLabel="Coming soon"
        disabled={!PAYMENTS_ENABLED}
        className="subwatch-vitra-pricing"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center gap-5 px-4 pb-10 pt-1 sm:px-6">
        {!PAYMENTS_ENABLED && (
          <p className="max-w-2xl text-center text-[11px] leading-5 text-white/40">
            Plan selection and online payment will be available when checkout is connected.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        )}
        <footer className="flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-[10px] text-white/40">
          <a className="transition-colors hover:text-white/80" href="/sales-terms">Terms of Sale</a>
          <a className="transition-colors hover:text-white/80" href="/cancel-subscription">Cancel your contract</a>
          <a className="transition-colors hover:text-white/80" href="/withdraw">Withdraw from contract</a>
        </footer>
      </div>
    </main>
  );
}
