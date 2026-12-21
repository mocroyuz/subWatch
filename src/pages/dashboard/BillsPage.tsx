import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { CalendarClock, Check, Plus, ReceiptText, Trash2, X } from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Panel } from "../../components/ui/Panel";
import { deleteBill, listBills, saveBill, type Bill, type BillCycle } from "../../services/financeService";

const CYCLES: { value: BillCycle; label: string }[] = [
  { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Every 3 months" }, { value: "yearly", label: "Yearly" },
];
const MONTHLY_FACTOR: Record<BillCycle, number> = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };
const blank = () => ({ title: "", provider: "", amount: "", currency: "EUR", billing_cycle: "monthly" as BillCycle, due_date: "", category: "Household", website_url: "", notes: "" });
const money = (amount: number, currency: string) => new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);

function addCycle(dateValue: string, cycle: BillCycle) {
  const date = new Date(dateValue + "T12:00:00");
  const originalDay = date.getDate();
  if (cycle === "weekly") date.setDate(date.getDate() + 7);
  if (cycle !== "weekly") {
    date.setDate(1);
    if (cycle === "monthly") date.setMonth(date.getMonth() + 1);
    if (cycle === "quarterly") date.setMonth(date.getMonth() + 3);
    if (cycle === "yearly") date.setFullYear(date.getFullYear() + 1);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(originalDay, lastDay));
  }
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

export function BillsPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Bill | null>(null);
  const [form, setForm] = useState(blank());
  const [formOpen, setFormOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setError("");
      setBills(await listBills());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load bills.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const recurringTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const bill of bills.filter((item) => item.status === "active")) {
      totals.set(bill.currency, (totals.get(bill.currency) ?? 0) + bill.amount * MONTHLY_FACTOR[bill.billing_cycle]);
    }
    return [...totals.entries()].map(([currency, amount]) => money(amount, currency)).join(" + ") || "—";
  }, [bills]);

  function openCreate() {
    setEditing(null); setForm(blank()); setFormOpen(true);
  }
  function openEdit(bill: Bill) {
    setFormOpen(true);
    setEditing(bill);
    setForm({
      title: bill.title, provider: bill.provider ?? "", amount: String(bill.amount),
      currency: bill.currency, billing_cycle: bill.billing_cycle, due_date: bill.due_date ?? "",
      category: bill.category, website_url: bill.website_url ?? "", notes: bill.notes ?? "",
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await saveBill({
        id: editing?.id,
        title: form.title,
        provider: form.provider || null,
        amount: Number(form.amount.replace(",", ".")),
        currency: form.currency,
        billing_cycle: form.billing_cycle,
        due_date: form.due_date || null,
        category: form.category,
        website_url: form.website_url || null,
        status: editing?.status ?? "active",
        notes: form.notes || null,
      });
      setEditing(null); setForm(blank()); setFormOpen(false); await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save this bill.");
    } finally { setBusy(false); }
  }

  async function markPaid(bill: Bill) {
    if (!bill.due_date) return;
    setBusy(true); setError("");
    try {
      await saveBill({
        id: bill.id, title: bill.title, provider: bill.provider, amount: bill.amount, currency: bill.currency,
        billing_cycle: bill.billing_cycle, due_date: addCycle(bill.due_date, bill.billing_cycle),
        category: bill.category, website_url: bill.website_url, status: bill.status, notes: bill.notes,
      });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update the next due date.");
    } finally { setBusy(false); }
  }

  async function remove(bill: Bill) {
    if (!window.confirm("Delete this bill?")) return;
    setBusy(true); setError("");
    try { await deleteBill(bill.id); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to delete this bill."); }
    finally { setBusy(false); }
  }

  async function toggleStatus(bill: Bill) {
    setBusy(true); setError("");
    try {
      await saveBill({
        id: bill.id, title: bill.title, provider: bill.provider, amount: bill.amount, currency: bill.currency,
        billing_cycle: bill.billing_cycle, due_date: bill.due_date, category: bill.category,
        website_url: bill.website_url, status: bill.status === "cancelled" ? "active" : "cancelled", notes: bill.notes,
      });
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update bill status."); }
    finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Bills & household expenses" description="Keep recurring household costs such as rent, utilities, insurance and memberships alongside your subscriptions."
        action={<button type="button" onClick={openCreate} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#171717] px-4 text-sm font-semibold text-white"><Plus className="size-4" /> Add a bill</button>} />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="flex min-h-[112px] flex-col justify-between rounded-[17px] border border-[#e6e6e6] bg-white px-4 py-4 shadow-[0_8px_26px_-24px_rgba(0,0,0,.4)] sm:px-5">
          <p className="text-[11px] font-medium text-ink-3">Active bills</p>
          <p className="text-[26px] font-semibold leading-tight tracking-[-.04em] tabular-nums text-ink">{loading ? "…" : bills.filter((bill) => bill.status === "active").length}</p>
        </div>
        <div className="flex min-h-[112px] min-w-0 flex-col justify-between rounded-[17px] border border-[#e6e6e6] bg-white px-4 py-4 shadow-[0_8px_26px_-24px_rgba(0,0,0,.4)] sm:px-5">
          <p className="text-[11px] font-medium text-ink-3">Estimated monthly total</p>
          <p className="break-words text-[19px] font-semibold leading-tight tracking-[-.03em] tabular-nums text-ink">{loading ? "…" : recurringTotals}</p>
        </div>
        <div className="flex min-h-[112px] flex-col justify-between rounded-[17px] border border-[#e6e6e6] bg-white px-4 py-4 shadow-[0_8px_26px_-24px_rgba(0,0,0,.4)] sm:px-5">
          <p className="text-[11px] font-medium text-ink-3">Due dates saved</p>
          <p className="text-[26px] font-semibold leading-tight tracking-[-.04em] tabular-nums text-ink">{loading ? "…" : bills.filter((bill) => bill.status === "active" && bill.due_date).length}</p>
        </div>
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {formOpen && (
        <Panel title={editing ? "Edit bill" : "New recurring bill"} className="mb-6">
          <form onSubmit={(event) => void submit(event)} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-[13px] font-medium text-ink">Bill name<input required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Electricity, rent…" className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
            <label className="text-[13px] font-medium text-ink">Provider<input value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} placeholder="Provider name" className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
            <label className="text-[13px] font-medium text-ink">Amount<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
            <label className="text-[13px] font-medium text-ink">Currency<select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm"><option>EUR</option><option>USD</option><option>GBP</option><option>CHF</option><option>CAD</option></select></label>
            <label className="text-[13px] font-medium text-ink">Billing cycle<select value={form.billing_cycle} onChange={(e) => setForm({ ...form, billing_cycle: e.target.value as BillCycle })} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm">{CYCLES.map((cycle) => <option key={cycle.value} value={cycle.value}>{cycle.label}</option>)}</select></label>
            <label className="text-[13px] font-medium text-ink">Next due date<input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
            <label className="text-[13px] font-medium text-ink">Category<input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Household, utility…" className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
            <label className="text-[13px] font-medium text-ink">Website<input type="url" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} placeholder="https://" className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label>
            <label className="text-[13px] font-medium text-ink sm:col-span-2 lg:col-span-3">Notes<textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1.5 w-full rounded-md border border-line-strong bg-white px-3 py-2 text-sm" /></label>
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3"><button disabled={busy} className="h-10 rounded-full bg-[#171717] px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save bill"}</button><button type="button" onClick={() => { setEditing(null); setForm(blank()); setFormOpen(false); }} className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm text-ink-2"><X className="size-4" /> Cancel</button></div>
          </form>
        </Panel>
      )}
      <Panel title="Your bills" description="Marking a bill as paid moves its next due date forward by one billing period." flush>
        {loading ? <p className="px-5 py-10 text-sm text-ink-3">Loading bills…</p> : bills.length === 0 ? (
          <div className="px-5 py-12 text-center"><ReceiptText className="mx-auto size-8 text-ink-3" /><p className="mt-3 text-sm font-medium text-ink">No bills saved yet</p><p className="mt-1 text-xs text-ink-3">Add household expenses to get a complete view of recurring costs.</p><button type="button" onClick={openCreate} className="mt-4 h-9 rounded-full bg-[#171717] px-4 text-xs font-semibold text-white">Add your first bill</button></div>
        ) : (
          <ul className="divide-y divide-line">{bills.map((bill) => <li key={bill.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
            <span className="inline-grid size-10 shrink-0 place-items-center rounded-xl bg-[#f3f3f3] text-[#333333]"><CalendarClock className="size-4" /></span>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{bill.title}</p><p className="mt-0.5 text-xs text-ink-3">{bill.provider || bill.category} · {bill.billing_cycle} · {bill.due_date ? "Due " + bill.due_date : "No due date"}</p>{bill.status === "cancelled" && <span className="mt-1 inline-block text-[11px] text-red-600">Paused / cancelled</span>}</div>
            <div className="text-right"><p className="text-sm font-semibold tabular-nums text-ink">{money(bill.amount, bill.currency)}</p><p className="text-[11px] text-ink-3">per {bill.billing_cycle.replace("ly", "")}</p></div>
            {bill.status === "active" && <button type="button" disabled={busy || !bill.due_date} onClick={() => void markPaid(bill)} title="Move next due date forward" className="inline-flex h-8 items-center gap-1 rounded-full border border-line px-3 text-xs font-medium text-ink disabled:opacity-40"><Check className="size-3.5" /> Paid</button>}
            <button type="button" disabled={busy} onClick={() => openEdit(bill)} className="h-8 rounded-full px-3 text-xs font-medium text-ink-2 hover:bg-[#f2f2f2]">Edit</button>
            <button type="button" disabled={busy} onClick={() => void toggleStatus(bill)} className="h-8 rounded-full px-3 text-xs font-medium text-ink-2 hover:bg-[#f2f2f2]">{bill.status === "cancelled" ? "Reactivate" : "Pause"}</button>
            <button type="button" disabled={busy} onClick={() => void remove(bill)} aria-label={"Delete " + bill.title} className="grid size-8 place-items-center rounded-full text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
          </li>)}</ul>
        )}
      </Panel>
    </>
  );
}
