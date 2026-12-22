import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { CalendarView, SubscriptionsView } from "../../components/SubscriptionViews";
import { useAuth } from "../../context/AuthContext";
import {
  deleteTrackedSubscription,
  listTrackedSubscriptions,
  saveTrackedSubscription,
  updateTrackedSubscriptionRenewal,
} from "../../services/subscriptionService";
import type { TrackedSubscription, TrackedSubscriptionCycle } from "../../types";
import { Check, X } from "lucide-react";

type BillingCycle = TrackedSubscriptionCycle;
type SubscriptionStatus = TrackedSubscription["status"];

type FormState = {
  name: string;
  amount: string;
  currency: string;
  frequency: BillingCycle;
  note: string;
  lastPaymentDate: string;
  nextRenewal: string;
  startDate: string;
  endDate: string;
  calendarColor: string;
  status: SubscriptionStatus;
};

const emptyForm = (): FormState => ({
  name: "",
  amount: "",
  currency: "EUR",
  frequency: "monthly",
  note: "",
  lastPaymentDate: "",
  nextRenewal: "",
  startDate: "",
  endDate: "",
  calendarColor: "#F7D11E",
  status: "active",
});

const inputClass = "mt-1.5 h-11 w-full rounded-xl border border-[#171717]/10 bg-white px-3 text-sm text-[#171717] outline-none transition placeholder:text-[#777777] focus:border-[#555555] focus:ring-2 focus:ring-[#555555]/10";

const SUBSCRIPTION_VIEW_STYLES = `
.subscription-management {
  --subscription-text:#171717;
  --subscription-muted:#555555;
  --subscription-faint:#777777;
  --subscription-glass:rgba(255,255,255,.72);
  --subscription-glass-3:#ffffff;
  --subscription-line:rgba(0,0,0,.10);
  --subscription-line-2:rgba(0,0,0,.16);
  --subscription-well:#f3f3f3;
  --subscription-float:#ffffff;
  --subscription-pill:#171717;
  --subscription-surface-2:rgba(255,255,255,.55);
  --subscription-shadow-lift:0 1px 2px rgba(20,32,42,.05),0 12px 30px -16px rgba(28,60,82,.24);
  --subscription-on-pill:#ffffff;
  --subscription-primary-ink:#555555;
  color:var(--subscription-text);
  min-width:0;
}
.subscription-pane {
  min-width:0;
  border:1px solid rgba(255,255,255,.9);
  border-radius:20px;
  background:rgba(255,255,255,.72);
  box-shadow:0 12px 34px -28px rgba(0,0,0,.3),inset 0 1px 0 rgba(255,255,255,.85);
  backdrop-filter:blur(18px);
}
.subscription-muted { color:var(--subscription-muted); }
.subscription-faint { color:var(--subscription-faint); }
.subscription-well { background:var(--subscription-well); }
.subscription-input {
  width:100%;
  height:40px;
  padding:0 14px;
  border:1px solid var(--subscription-line-2);
  border-radius:12px;
  background:rgba(255,255,255,.88);
  color:var(--subscription-text);
  font:inherit;
  outline:none;
}
.subscription-input:focus { border-color:#555555; box-shadow:0 0 0 3px rgba(247,209,30,.1); }
.subscription-btn {
  display:inline-flex;
  min-height:40px;
  align-items:center;
  justify-content:center;
  gap:7px;
  border:1px solid var(--subscription-line-2);
  border-radius:999px;
  padding:0 15px;
  background:rgba(255,255,255,.88);
  color:var(--subscription-text);
  font-size:13px;
  font-weight:600;
  transition:background .18s ease,border-color .18s ease;
}
.subscription-btn:hover { background:#fafafa; border-color:rgba(0,0,0,.24); }
.subscription-btn-ink { background:#171717; border-color:#171717; color:white; }
.subscription-btn-ink:hover { background:#333333; border-color:#333333; }
.subscription-btn-sm { min-height:34px; padding:0 11px; font-size:12px; }
.subscription-float {
  border:1px solid var(--subscription-line);
  background:var(--subscription-float);
  color:var(--subscription-text);
  box-shadow:0 24px 60px -28px rgba(33,33,33,.35);
}
.subscription-row:hover { background:rgba(237,242,238,.55); }
`;

export function SubscriptionManagementPage() {
  const { user } = useAuth();
  const location = useLocation();
  const isCalendar = location.pathname.endsWith("/calendar");

  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrackedSubscription | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await listTrackedSubscriptions();
      setSubscriptions(rows);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load your subscriptions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    listTrackedSubscriptions()
      .then((rows) => { if (current) setSubscriptions(rows); })
      .catch((cause: unknown) => {
        if (current) setError(cause instanceof Error ? cause.message : "Unable to load your subscriptions.");
      })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [user?.id]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) {
        setModalOpen(false);
        setEditing(null);
        setFormError("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, saving]);

  function openAdd() {
    setEditing(null);
    setForm(emptyForm());
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(subscription: TrackedSubscription) {
    setEditing(subscription);
    setForm({
      name: subscription.name,
      amount: String(subscription.amount),
      currency: subscription.currency,
      frequency: subscription.frequency,
      note: subscription.note,
      lastPaymentDate: subscription.lastPaymentDate ?? "",
      nextRenewal: subscription.nextRenewal ?? "",
      startDate: subscription.startDate ?? "",
      endDate: subscription.endDate ?? "",
      calendarColor: subscription.calendarColor ?? "#F7D11E",
      status: subscription.status,
    });
    setFormError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setFormError("");
  }

  function updateForm<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    if (formError) setFormError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = form.name.trim();
    const amount = Number(form.amount.trim().replace(",", "."));
    if (!name) {
      setFormError("Enter the subscription name.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
      setFormError("Enter a valid amount greater than zero.");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (form.lastPaymentDate && form.lastPaymentDate > today) {
      setFormError("The last payment date cannot be in the future.");
      return;
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setFormError("The subscription end date must be after its start date.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const result = await saveTrackedSubscription({
        name,
        amount,
        currency: form.currency,
        frequency: form.frequency,
        note: form.note,
        lastPaymentDate: form.lastPaymentDate || null,
        nextRenewal: form.nextRenewal || null,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        calendarColor: form.calendarColor,
        status: form.status,
      });
      setSubscriptions((current) => {
        const exists = current.some((item) => item.id === result.subscription.id);
        return exists
          ? current.map((item) => item.id === result.subscription.id ? result.subscription : item)
          : [...current, result.subscription];
      });
      setModalOpen(false);
      setEditing(null);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "The subscription could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSetRenewal(id: string, date: string | null) {
    try {
      const updated = await updateTrackedSubscriptionRenewal(id, date);
      setSubscriptions((current) => current.map((item) => item.id === id ? updated : item));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The renewal date could not be saved.");
    }
  }

  async function handleDelete(subscription: TrackedSubscription) {
    const confirmed = window.confirm(`Delete ${subscription.name} from your subscriptions?`);
    if (!confirmed) return;
    try {
      await deleteTrackedSubscription(subscription.id);
      setSubscriptions((current) => current.filter((item) => item.id !== subscription.id));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The subscription could not be deleted.");
    }
  }

  return (
    <div className="subscription-management space-y-6">
      <style>{SUBSCRIPTION_VIEW_STYLES}</style>
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-center justify-between gap-3">
            <span>{error}</span>
            <button type="button" onClick={() => void loadSubscriptions()} className="shrink-0 font-semibold underline underline-offset-2">Retry</button>
          </div>
        </div>
      )}

      {isCalendar ? (
        <CalendarView subscriptions={subscriptions} loading={loading} onAdd={openAdd} onSetRenewal={handleSetRenewal} onEdit={openEdit} />
      ) : (
        <SubscriptionsView
          subscriptions={subscriptions}
          loading={loading}
          onAdd={openAdd}
          onSetRenewal={handleSetRenewal}
          onEdit={openEdit}
          onDelete={(subscription) => { void handleDelete(subscription); }}
        />
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#111111]/45 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="subscription-form-title"
            className="my-auto w-full max-w-[560px] overflow-hidden rounded-[24px] border border-white/80 bg-[#ffffff] shadow-[0_30px_90px_-28px_rgba(23,23,23,.45)]"
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#171717]/10 px-6 py-5">
              <div>
                <h2 id="subscription-form-title" className="text-xl font-semibold tracking-tight text-[#171717]">
                  {editing ? "Edit subscription" : "Add a subscription"}
                </h2>
                <p className="mt-1 text-sm text-[#666666]">Keep the price and payment dates up to date.</p>
              </div>
              <button type="button" onClick={closeModal} disabled={saving} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full text-[#666666] transition hover:bg-[#f3f3f3] disabled:opacity-50">
                <X size={18} />
              </button>
            </header>
            <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-[#555555] sm:col-span-2">
                  Service name
                  <input required maxLength={100} disabled={Boolean(editing)} value={form.name} onChange={(event) => updateForm("name", event.target.value)} placeholder="e.g. Netflix" className={inputClass} />
                </label>
                <label className="text-sm font-medium text-[#555555]">
                  Price
                  <input required type="number" min="0.01" max="1000000" step="0.01" value={form.amount} onChange={(event) => updateForm("amount", event.target.value)} placeholder="9.99" className={inputClass} />
                </label>
                <label className="text-sm font-medium text-[#555555]">
                  Currency
                  <select value={form.currency} onChange={(event) => updateForm("currency", event.target.value)} className={inputClass}>
                    <option value="EUR">EUR · €</option>
                    <option value="USD">USD · $</option>
                    <option value="GBP">GBP · £</option>
                    <option value="CHF">CHF</option>
                    <option value="CAD">CAD · CA$</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-[#555555]">
                  Billing frequency
                  <select value={form.frequency} onChange={(event) => updateForm("frequency", event.target.value as BillingCycle)} className={inputClass}>
                    <option value="weekly">Every week</option>
                    <option value="monthly">Every month</option>
                    <option value="quarterly">Every 3 months</option>
                    <option value="yearly">Every year</option>
                    <option value="one_time">One-time payment</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-[#555555]">
                  Status
                  <select value={form.status} onChange={(event) => updateForm("status", event.target.value as SubscriptionStatus)} className={inputClass}>
                    <option value="active">Active</option>
                    <option value="trial">Trial</option>
                    <option value="paused">Paused</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-[#555555]">
                  Last payment date
                  <input type="date" max={new Date().toISOString().slice(0, 10)} value={form.lastPaymentDate} onChange={(event) => updateForm("lastPaymentDate", event.target.value)} className={inputClass} />
                </label>
                <label className="text-sm font-medium text-[#555555]">
                  Next payment date
                  <input type="date" value={form.nextRenewal} onChange={(event) => updateForm("nextRenewal", event.target.value)} className={inputClass} />
                </label>
                <label className="text-sm font-medium text-[#555555]">
                  Subscription start
                  <input type="date" value={form.startDate} onChange={(event) => updateForm("startDate", event.target.value)} className={inputClass} />
                </label>
                <label className="text-sm font-medium text-[#555555]">
                  Subscription end (optional)
                  <input type="date" min={form.startDate || undefined} value={form.endDate} onChange={(event) => updateForm("endDate", event.target.value)} className={inputClass} />
                </label>
                <fieldset className="sm:col-span-2">
                  <legend className="text-sm font-medium text-[#555555]">Calendar color</legend>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {["#E50914", "#1DB954", "#1877F2", "#F7D11E", "#FF6D00", "#8B5CF6", "#EC4899", "#14B8A6", "#64748B"].map((color) => (
                      <button key={color} type="button" aria-label={"Choose " + color} aria-pressed={form.calendarColor === color} onClick={() => updateForm("calendarColor", color)} className={"grid size-7 place-items-center rounded-full border-2 " + (form.calendarColor === color ? "border-[#171717]" : "border-transparent")} style={{ backgroundColor: color }}>
                        {form.calendarColor === color && <span className="text-[11px] font-bold text-white">✓</span>}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="text-sm font-medium text-[#555555] sm:col-span-2">
                  Note
                  <textarea rows={2} maxLength={500} value={form.note} onChange={(event) => updateForm("note", event.target.value)} placeholder="Optional note" className="mt-1.5 w-full resize-y rounded-xl border border-[#171717]/10 bg-white px-3 py-3 text-sm text-[#171717] outline-none transition placeholder:text-[#777777] focus:border-[#555555] focus:ring-2 focus:ring-[#555555]/10" />
                </label>
              </div>
              {formError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
              <footer className="flex flex-col-reverse justify-end gap-2 border-t border-[#171717]/10 pt-4 sm:flex-row">
                <button type="button" onClick={closeModal} disabled={saving} className="h-11 rounded-xl border border-[#171717]/15 px-5 text-sm font-semibold text-[#555555] transition hover:bg-[#f3f3f3] disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:cursor-wait disabled:opacity-60">
                  <Check size={16} />
                  {saving ? "Saving…" : editing ? "Save changes" : "Add subscription"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
