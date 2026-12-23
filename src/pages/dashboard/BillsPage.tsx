import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Check, Plus } from "lucide-react";
import { ConfirmButton, Dialog, Empty, Field, Headline, Row, Rows, Section, ToolPage, inkButton, inputStyle, lineButton, quietButton, showDate, useText } from "../../components/tools/kit";
import { formatMoney } from "../../lib/pro";
import { daysBetween, inDays, parseISO, startOfToday } from "../../lib/schedule";
import { deleteBill, listBills, saveBill, type Bill, type BillCycle } from "../../services/financeService";

const CYCLES: BillCycle[] = ["weekly", "monthly", "quarterly", "yearly"];
const MONTHLY_FACTOR: Record<BillCycle, number> = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };
const blank = (category = "") => ({ title: "", provider: "", amount: "", currency: "EUR", billing_cycle: "monthly" as BillCycle, due_date: "", category, website_url: "", notes: "" });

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
  const { language, text } = useText();
  const cycleName = (cycle: BillCycle) => text(({ weekly: "Every week", monthly: "Every month", quarterly: "Every 3 months", yearly: "Every year" } as const)[cycle], ({ weekly: "Chaque semaine", monthly: "Chaque mois", quarterly: "Tous les 3 mois", yearly: "Chaque année" } as const)[cycle]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Bill | null>(null);
  const [form, setForm] = useState(blank());
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setBills(await listBills());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : text("Unable to load bills.", "Impossible de charger les factures."));
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const active = bills.filter((bill) => bill.status === "active").sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"));
  const paused = bills.filter((bill) => bill.status !== "active");
  const total = (factor: number) => {
    const sums = new Map<string, number>();
    for (const bill of active) sums.set(bill.currency, (sums.get(bill.currency) ?? 0) + bill.amount * MONTHLY_FACTOR[bill.billing_cycle] * factor);
    return [...sums].map(([currency, amount]) => formatMoney(amount, currency, language)).join(" + ");
  };
  const next = useMemo(() => active.find((bill) => bill.due_date && parseISO(bill.due_date) >= startOfToday()), [bills]);

  function open(bill: Bill | null) {
    setEditing(bill);
    setFormError("");
    setForm(bill ? {
      title: bill.title, provider: bill.provider ?? "", amount: String(bill.amount),
      currency: bill.currency, billing_cycle: bill.billing_cycle, due_date: bill.due_date ?? "",
      category: bill.category, website_url: bill.website_url ?? "", notes: bill.notes ?? "",
    } : blank(text("Household", "Foyer")));
    setFormOpen(true);
  }

  /** Runs a change, then reloads. Resolves to false when it failed, with the reason on the page or in the form. */
  async function run(change: () => Promise<unknown>, failure: string, inForm = false) {
    setBusy(true); setError(""); setFormError("");
    try { await change(); await refresh(); return true; }
    catch (cause) { (inForm ? setFormError : setError)(cause instanceof Error ? cause.message : failure); return false; }
    finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await run(() => saveBill({
      id: editing?.id, title: form.title, provider: form.provider || null, amount: Number(form.amount.replace(",", ".")),
      currency: form.currency, billing_cycle: form.billing_cycle, due_date: form.due_date || null, category: form.category,
      website_url: form.website_url || null, status: editing?.status ?? "active", notes: form.notes || null,
    }), text("Unable to save this bill.", "Impossible d’enregistrer cette facture."), true);
    if (saved) setFormOpen(false);
  }

  const update = (bill: Bill, change: Partial<Bill>) => {
    const { id, title, provider, amount, currency, billing_cycle, due_date, category, website_url, status, notes } = { ...bill, ...change };
    return saveBill({ id, title, provider, amount, currency, billing_cycle, due_date, category, website_url, status, notes });
  };
  const markPaid = (bill: Bill) => void run(() => update(bill, { due_date: addCycle(bill.due_date!, bill.billing_cycle) }), text("Unable to update the next due date.", "Impossible de mettre à jour la prochaine échéance."));
  const setStatus = (bill: Bill, status: Bill["status"]) => run(() => update(bill, { status }), text("Unable to update this bill.", "Impossible de mettre à jour cette facture."), formOpen);

  const dueText = (bill: Bill) => {
    if (!bill.due_date) return text("No due date", "Pas d’échéance");
    const days = daysBetween(startOfToday(), parseISO(bill.due_date));
    return days < 0 ? text("Due date passed", "Échéance passée") : text(`Due ${inDays(days, language)}`, `À payer ${inDays(days, language)}`);
  };
  const row = (bill: Bill) => (
    <Row key={bill.id} actionsWidth="sm:w-[212px]" dim={bill.status !== "active"} title={bill.title}
      leading={<span aria-hidden="true" className="grid size-12 shrink-0 place-content-center rounded-[14px] bg-[var(--cb-well)] text-center">
        {bill.due_date ? <><b className="text-[17px] font-semibold leading-none">{Number(bill.due_date.slice(8))}</b><span className="cb-muted mt-0.5 text-[11.5px] leading-none">{showDate(bill.due_date, language, { month: "short" })}</span></> : <span className="cb-muted">–</span>}
      </span>}
      meta={[dueText(bill), bill.provider || (bill.category === "Household" ? text("Household", "Foyer") : bill.category)].filter(Boolean).join(", ")}
      value={formatMoney(bill.amount, bill.currency, language)} valueMeta={cycleName(bill.billing_cycle)}>
      {bill.status === "active"
        ? bill.due_date && <button type="button" disabled={busy} onClick={() => markPaid(bill)} aria-label={text(`Mark ${bill.title} as paid`, `Marquer ${bill.title} comme payée`)} className={lineButton}><Check size={15} aria-hidden="true" />{text("Paid", "Payée")}</button>
        : <button type="button" disabled={busy} onClick={() => void setStatus(bill, "active")} className={lineButton}>{text("Resume", "Reprendre")}</button>}
      <button type="button" disabled={busy} onClick={() => open(bill)} aria-label={text(`Edit ${bill.title}`, `Modifier ${bill.title}`)} className={quietButton}>{text("Edit", "Modifier")}</button>
    </Row>
  );
  const addButton = <button type="button" onClick={() => open(null)} className={inkButton}><Plus size={17} aria-hidden="true" />{text("Add a bill", "Ajouter une facture")}</button>;

  return (
    <ToolPage title={text("Bills", "Factures")} description={text("Rent, energy, insurance: your household costs, next to your subscriptions.", "Loyer, énergie, assurances : les charges de votre foyer, à côté de vos abonnements.")}
      action={bills.length > 0 && addButton} error={error} loading={loading}>
      {active.length > 0 && (
        <Headline label={text("Per month, on average", "Par mois, en moyenne")} value={total(1)}
          note={next?.due_date ? text(`Next: ${next.title}, ${showDate(next.due_date, language, { day: "numeric", month: "long" })}`, `Prochaine : ${next.title}, le ${showDate(next.due_date, language, { day: "numeric", month: "long" })}`) : undefined}
          others={[{ label: text("Per year", "Par an"), value: total(12) }, { label: text("Bills", "Factures"), value: String(active.length) }]} />
      )}
      {bills.length === 0 && (
        <div className="mt-9"><Empty title={text("No bill yet", "Aucune facture pour le moment")} action={addButton}>{text("Add the first one to see what your household costs each month and what is due next.", "Ajoutez la première pour voir ce que coûte votre foyer chaque mois et ce qu’il faut payer ensuite.")}</Empty></div>
      )}
      {active.length > 0 && <Section title={text("To pay", "À payer")} hint={text("“Paid” moves the bill to its next due date.", "« Payée » fait passer la facture à l’échéance suivante.")}><Rows>{active.map(row)}</Rows></Section>}
      {paused.length > 0 && <Section title={text("Paused", "En pause")}><Rows>{paused.map(row)}</Rows></Section>}

      {formOpen && (
        <Dialog title={editing ? text("Edit the bill", "Modifier la facture") : text("New bill", "Nouvelle facture")} onClose={() => setFormOpen(false)}>
          <form onSubmit={(event) => void submit(event)}>
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <Field wide label={text("Name", "Nom")}><input required autoFocus maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={text("Electricity, rent…", "Électricité, loyer…")} className={inputStyle} /></Field>
              <Field label={text("Amount", "Montant")}>
                <span className="flex gap-2">
                  <input required type="number" min="0.01" step="0.01" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={inputStyle} />
                  <select aria-label={text("Currency", "Devise")} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className={`${inputStyle} !w-[92px] shrink-0`}>{["EUR", "USD", "GBP", "CHF", "CAD"].map((code) => <option key={code}>{code}</option>)}</select>
                </span>
              </Field>
              <Field label={text("How often", "Fréquence")}><select value={form.billing_cycle} onChange={(e) => setForm({ ...form, billing_cycle: e.target.value as BillCycle })} className={inputStyle}>{CYCLES.map((cycle) => <option key={cycle} value={cycle}>{cycleName(cycle)}</option>)}</select></Field>
              <Field label={text("Next due date", "Prochaine échéance")}><input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className={inputStyle} /></Field>
              <Field label={text("Provider", "Fournisseur")}><input value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} className={inputStyle} /></Field>
            </div>
            <details className="mt-5" open={Boolean(editing && (editing.website_url || editing.notes))}>
              <summary className="cb-muted inline-flex min-h-11 cursor-pointer items-center text-[14.5px] font-semibold underline decoration-[var(--cb-line-2)] underline-offset-4 hover:text-[var(--cb-text)]">{text("Category, website and notes", "Catégorie, site web et notes")}</summary>
              <div className="mt-2 grid gap-x-4 gap-y-5 sm:grid-cols-2">
                <Field label={text("Category", "Catégorie")}><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputStyle} /></Field>
                <Field label={text("Website", "Site web")}><input type="url" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} placeholder="https://" className={inputStyle} /></Field>
                <Field wide label={text("Notes", "Notes")}><textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="cb-input !h-auto !py-3 !text-[15px]" /></Field>
              </div>
            </details>
            {formError && <p role="alert" className="mt-4 text-[14.5px] text-[var(--cb-down)]">{formError}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <button type="submit" disabled={busy} className={inkButton}>{busy ? text("Saving…", "Enregistrement…") : text("Save", "Enregistrer")}</button>
              {editing && (
                <span className="ml-auto flex flex-wrap gap-1">
                  {editing.status === "active" && <button type="button" disabled={busy} onClick={() => void setStatus(editing, "cancelled").then((done) => { if (done) setFormOpen(false); })} className={quietButton}>{text("Pause", "Mettre en pause")}</button>}
                  <ConfirmButton label={text("Delete", "Supprimer")} disabled={busy} onConfirm={() => void run(() => deleteBill(editing.id), text("Unable to delete this bill.", "Impossible de supprimer cette facture."), true).then((done) => { if (done) setFormOpen(false); })} />
                </span>
              )}
            </div>
          </form>
        </Dialog>
      )}
    </ToolPage>
  );
}
