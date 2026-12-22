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
      monthly: plan.price,
      // No annual discount is configured in SubWatch's current pricing data.
      yearly: plan.price,
      features: plan.features,
      popular: Boolean(plan.highlighted),
    })),
    {
      id: "custom",
      name: "Custom",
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
    <main className="min-h-screen overflow-hidden bg-[#060606] text-white">
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pb-2 pt-10 sm:px-6 sm:pt-12">
        <header className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
          <div className="max-w-2xl">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/55">SUBWATCH MEMBERSHIP</p>
            <h1 className="text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">Choose your plan.</h1>
            <p className="mt-3 text-sm leading-6 text-white/55 sm:text-[15px]">
              Everything you need to stay on top of your subscriptions.
            </p>
          </div>
          {user && (
            <div className="inline-flex max-w-full items-center gap-3 rounded-full border border-white/15 bg-white/[0.07] py-1.5 pl-4 pr-1.5 backdrop-blur-xl">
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
          <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 text-sm text-white/80 shadow-lg backdrop-blur-xl">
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
        ctaLabel={PAYMENTS_ENABLED ? "Get Started" : "Payment coming soon"}
        className="subwatch-vitra-pricing"
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-5 px-4 pb-10 pt-2 sm:px-6">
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
        <footer className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-[10px] text-white/40">
          <a className="transition-colors hover:text-white/80" href="/sales-terms">Terms of Sale</a>
          <a className="transition-colors hover:text-white/80" href="/cancel-subscription">Cancel your contract</a>
          <a className="transition-colors hover:text-white/80" href="/withdraw">Withdraw from contract</a>
        </footer>
      </div>
    </main>
  );
}
