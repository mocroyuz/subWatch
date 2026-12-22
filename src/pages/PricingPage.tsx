import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, LogOut, Lock, Sparkles } from "lucide-react";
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

const FREQUENCY_LABELS: Record<string, string> = {
  weekly: "par semaine",
  monthly: "par mois",
  yearly: "par an",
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

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <section className="border-b border-line bg-canvas">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-16">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">
                <Sparkles size={14} aria-hidden="true" />
                Almost there
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Choose your SubWatch plan</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-ink-2 sm:text-[15px]">
                Choose the plan that fits the way you manage your subscriptions. Your first subscription is waiting to be added once your plan is activated.
              </p>
            </div>

            {user && (
              <div className="flex max-w-full items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 shadow-xs">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-ink">{user.name}</p>
                  <p className="truncate text-[11px] text-ink-3">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={signingOut}
                  className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-line px-3 text-[11px] font-semibold text-ink-2 transition hover:bg-canvas-2 disabled:opacity-50"
                >
                  <LogOut size={14} aria-hidden="true" />
                  {signingOut ? "Signing out…" : "Log out"}
                </button>
              </div>
            )}
          </div>

          {pending && (
            <div className="mt-8 rounded-2xl border border-[#f0d760] bg-[#fff9df] p-4 text-[#24211a] sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#75631f]">Your first subscription</p>
                  <h2 className="mt-1 truncate text-lg font-semibold">{pending.name}</h2>
                  <p className="mt-1 text-[12px] text-[#62572e]">
                    {pending.frequency in FREQUENCY_LABELS ? FREQUENCY_LABELS[pending.frequency] : pending.frequency}
                    {pending.lastPaymentDate ? ` · Last payment ${pending.lastPaymentDate}` : ""}
                  </p>
                </div>
                <p className="shrink-0 text-xl font-semibold tabular-nums">
                  {new Intl.NumberFormat("fr-FR", { style: "currency", currency: pending.currency }).format(pending.amount)}
                </p>
              </div>
              <p className="mt-3 text-[11px] leading-5 text-[#75631f]">
                This information is saved temporarily in this browser session. It has not been added to your SubWatch subscription list or database.
              </p>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-4 text-[11px] text-ink-3">
            <span className="inline-flex items-center gap-1.5"><Lock size={13} aria-hidden="true" /> Secure account access</span>
            <span className="inline-flex items-center gap-1.5"><Check size={13} aria-hidden="true" /> Clear plan features</span>
            <span className="inline-flex items-center gap-1.5"><Check size={13} aria-hidden="true" /> Manage or cancel your plan</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Plans and pricing</h2>
            <p className="mt-1 text-[13px] text-ink-2">Billed monthly. Compare what is included in each plan.</p>
          </div>
          <span className="rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold text-ink-3">
            {PAYMENTS_ENABLED ? "Checkout available" : "Online payment not enabled"}
          </span>
        </div>

        <div className="grid items-stretch gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className={`flex min-w-0 flex-col rounded-2xl border bg-white p-5 shadow-xs sm:p-6 ${plan.highlighted ? "border-ink shadow-md" : "border-line"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{plan.name}</h3>
                {plan.highlighted && <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold text-white">Popular</span>}
              </div>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-3xl font-semibold tracking-tight tabular-nums">{formatCurrency(plan.price).replace(/\.00$/, "")}</span>
                <span className="text-[12px] text-ink-3">/ month</span>
              </p>
              <p className="mt-2 min-h-10 text-[12.5px] leading-5 text-ink-2">{plan.description}</p>

              <button
                type="button"
                disabled={!PAYMENTS_ENABLED}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 text-[12px] font-semibold text-white transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:bg-[#e8e8e8] disabled:text-[#777]"
                title={!PAYMENTS_ENABLED ? "Stripe checkout has not been connected yet." : `Choose ${plan.name}`}
              >
                {PAYMENTS_ENABLED ? `Choose ${plan.name}` : "Payment coming soon"}
                <ArrowRight size={14} aria-hidden="true" />
              </button>

              <ul className="mt-6 grid gap-3 border-t border-line pt-5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-[12px] leading-5 text-ink-2">
                    <Check size={15} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        {!PAYMENTS_ENABLED && (
          <div className="mt-7 rounded-2xl border border-line bg-white px-4 py-4 sm:px-5">
            <p className="text-[13px] font-semibold">Online checkout is not connected yet</p>
            <p className="mt-1 text-[12px] leading-5 text-ink-2">
              You can compare the plans here, but no payment can be made from this page yet. We have not simulated a payment or activated a plan.
            </p>
          </div>
        )}

        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-[11px] text-ink-3">
          <p>Questions about billing? See our <a className="underline underline-offset-2" href="/sales-terms">Terms of Sale</a>.</p>
          {user && (
            <button type="button" onClick={() => void handleLogout()} disabled={signingOut} className="inline-flex items-center gap-2 font-semibold text-ink-2 underline underline-offset-2 disabled:opacity-50">
              <LogOut size={13} aria-hidden="true" />
              Log out of SubWatch
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
