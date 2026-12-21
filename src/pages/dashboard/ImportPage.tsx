import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, LoaderCircle, RefreshCw } from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Panel } from "../../components/ui/Panel";
import { listTrackedSubscriptions, saveTrackedSubscription } from "../../services/subscriptionService";
import type { TrackedSubscription } from "../../types";
import {
  listImportedTransactions,
  saveImportedTransactions,
  type ImportedTransaction,
  type ImportedTransactionInput,
} from "../../services/financeService";

type ParsedTransaction = ImportedTransactionInput;
type Candidate = {
  merchant: string;
  amount: number;
  currency: string;
  frequency: "weekly" | "monthly" | "quarterly" | "yearly";
  lastPaymentDate: string;
  count: number;
  confidence: number;
};

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/https?:\/\/|www\./g, "").replace(/[^a-z0-9]+/g, " ").trim();

function normalizeMerchant(value: string) {
  const clean = normalize(value).replace(/\b(card|debit|purchase|payment|direct debit|sepa|transaction|payment to)\b/g, " ")
    .replace(/\b\d{3,}\b/g, " ").replace(/\s+/g, " ").trim();
  const aliases: Record<string, string> = {
    "netflix com": "Netflix", "netflix": "Netflix", "spotify": "Spotify",
    "youtube premium": "YouTube Premium", "google youtube": "YouTube Premium",
    "disney plus": "Disney+", "disney": "Disney+", "amazon prime": "Amazon Prime",
    "amzn prime": "Amazon Prime", "apple bill": "Apple", "apple com bill": "Apple",
    "icloud": "iCloud+", "openai": "ChatGPT", "chatgpt": "ChatGPT",
    "adobe": "Adobe", "canva": "Canva", "dropbox": "Dropbox",
    "microsoft": "Microsoft", "xbox": "Xbox", "playstation": "PlayStation",
  };
  return aliases[clean] ?? (value.trim().replace(/\s+/g, " ").slice(0, 100) || "Unknown merchant");
}

function parseCsv(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiters: string[] = [";", ",", "\t"];
  const delimiter = delimiters.sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0] ?? ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(cell.trim()); cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim()); cell = "";
      if (row.some((value) => value.length)) rows.push(row);
      row = [];
    } else {
      cell += char;
    }
  }
  row.push(cell.trim());
  if (row.some((value) => value.length)) rows.push(row);
  return rows;
}

function parseDate(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const compact = value.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) return compact[1] + "-" + compact[2] + "-" + compact[3];
  const iso = value.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) return value.match(/^\d{4}-\d{2}-\d{2}$/) ? value : iso[1] + "-" + iso[2]!.padStart(2, "0") + "-" + iso[3]!.padStart(2, "0");
  const eu = value.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{2,4})$/);
  if (eu) {
    const year = Number(eu[3]) < 100 ? 2000 + Number(eu[3]) : Number(eu[3]);
    const month = Number(eu[2]);
    const day = Number(eu[1]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.getFullYear() + "-" + String(parsed.getMonth() + 1).padStart(2, "0") + "-" + String(parsed.getDate()).padStart(2, "0");
}

function parseAmount(raw: string): number | null {
  let value = raw.replace(/[\s\u00a0€$£]/g, "").replace(/[^\d,.-]/g, "");
  if (!value) return null;
  const comma = value.lastIndexOf(",");
  const dot = value.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? "," : ".";
    value = value.replace(decimal === "," ? /\./g : /,/g, "").replace(decimal, ".");
  } else if (comma >= 0) {
    value = /,\d{1,2}$/.test(value) ? value.replace(",", ".") : value.replace(/,/g, "");
  } else if ((value.match(/\./g) ?? []).length > 1) {
    const parts = value.split(".");
    const decimal = parts.pop();
    value = parts.join("") + "." + decimal;
  }
  const amount = Number(value);
  return Number.isFinite(amount) && amount !== 0 ? Math.round(Math.abs(amount) * 100) / 100 : null;
}

function headerIndex(headers: string[], aliases: string[]) {
  return headers.findIndex((header) => aliases.some((alias) => header.includes(alias)));
}

function parseCsvTransactions(raw: string, positiveAreExpenses: boolean, defaultCurrency: string): ParsedTransaction[] {
  const rows = parseCsv(raw);
  if (rows.length < 2) throw new Error("Le fichier ne contient pas assez de lignes pour importer des paiements.");
  const headers = rows[0]!.map(normalize);
  const dateIndex = headerIndex(headers, ["date", "booking date", "transaction date", "operation date", "value date"]);
  const descriptionIndex = headerIndex(headers, ["description", "label", "merchant", "details", "name", "libelle", "operation"]);
  const amountIndex = headerIndex(headers, ["amount", "montant", "transaction amount", "value"]);
  const debitIndex = headerIndex(headers, ["debit", "withdrawal", "outgoing"]);
  const creditIndex = headerIndex(headers, ["credit", "deposit", "incoming"]);
  const currencyIndex = headerIndex(headers, ["currency", "devise"]);
  if (dateIndex < 0 || descriptionIndex < 0 || (amountIndex < 0 && debitIndex < 0 && creditIndex < 0)) {
    throw new Error("Colonnes non reconnues. Le fichier doit contenir au minimum une date, un libellé et un montant (ou débit/crédit).");
  }
  const transactions: ParsedTransaction[] = [];
  for (const row of rows.slice(1)) {
    const date = parseDate(row[dateIndex] ?? "");
    const description = (row[descriptionIndex] ?? "").trim();
    if (!date || !description) continue;
    const debit = debitIndex >= 0 ? parseAmount(row[debitIndex] ?? "") : null;
    const credit = creditIndex >= 0 ? parseAmount(row[creditIndex] ?? "") : null;
    const rawAmount = amountIndex >= 0 ? Number((row[amountIndex] ?? "").replace(",", ".")) : NaN;
    const parsedAmount = amountIndex >= 0 ? parseAmount(row[amountIndex] ?? "") : null;
    let direction: "debit" | "credit" = "debit";
    let amount = parsedAmount;
    if (debit !== null || credit !== null) {
      if (debit !== null) { amount = debit; direction = "debit"; }
      else { amount = credit; direction = "credit"; }
    } else if ((row[amountIndex] ?? "").trim().startsWith("-") || (Number.isFinite(rawAmount) && rawAmount < 0)) {
      direction = "debit";
    } else if (!positiveAreExpenses) {
      direction = "credit";
    }
    if (!amount) continue;
    const currencyRaw = currencyIndex >= 0 ? (row[currencyIndex] ?? "").trim().toUpperCase() : "";
    const currency = /^[A-Z]{3}$/.test(currencyRaw) ? currencyRaw : defaultCurrency;
    const merchantKey = normalizeMerchant(description);
    transactions.push({
      transaction_date: date,
      description,
      merchant_key: normalize(merchantKey) || "unknown",
      amount,
      currency,
      direction,
      fingerprint: date + "|" + amount.toFixed(2) + "|" + currency + "|" + normalize(description),
    });
  }
  return transactions;
}

function parseOfxTransactions(raw: string, defaultCurrency: string): ParsedTransaction[] {
  const blocks = raw.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi) ?? [];
  if (!blocks.length) throw new Error("Aucune opération OFX reconnue dans ce fichier.");
  return blocks.flatMap((block) => {
    const field = (tag: string) => block.match(new RegExp("<" + tag + ">([^<\\r\\n]+)", "i"))?.[1]?.trim() ?? "";
    const date = parseDate(field("DTPOSTED").slice(0, 8).replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3"));
    const amountRaw = field("TRNAMT");
    const amount = parseAmount(amountRaw);
    const description = field("NAME") || field("MEMO") || "Bank transaction";
    if (!date || !amount) return [];
    const amountIsNegative = amountRaw.trim().startsWith("-");
    const merchantKey = normalizeMerchant(description);
    return [{
      transaction_date: date,
      description,
      merchant_key: normalize(merchantKey) || "unknown",
      amount,
      currency: defaultCurrency,
      direction: amountIsNegative ? "debit" as const : "credit" as const,
      fingerprint: date + "|" + amount.toFixed(2) + "|" + defaultCurrency + "|" + normalize(description),
    }];
  });
}

function detectFrequency(days: number[]): Candidate["frequency"] | null {
  if (!days.length) return null;
  const sorted = [...days].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)]!;
  if (median >= 6 && median <= 8) return "weekly";
  if (median >= 25 && median <= 35) return "monthly";
  if (median >= 80 && median <= 100) return "quarterly";
  if (median >= 350 && median <= 380) return "yearly";
  return null;
}

function detectRecurring(rows: ImportedTransaction[]): Candidate[] {
  const groups = new Map<string, ImportedTransaction[]>();
  for (const row of rows) {
    if (row.direction !== "debit") continue;
    const key = row.merchant_key + "|" + row.currency;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const candidates: Candidate[] = [];
  for (const entries of groups.values()) {
    const ordered = [...entries].sort((a, b) => a.transaction_date.localeCompare(b.transaction_date));
    if (ordered.length < 2) continue;
    const gaps = ordered.slice(1).map((entry, index) =>
      (new Date(entry.transaction_date + "T00:00:00").getTime() -
       new Date(ordered[index]!.transaction_date + "T00:00:00").getTime()) / 86400000);
    const frequency = detectFrequency(gaps.filter((gap) => gap > 0));
    if (!frequency) continue;
    const amounts = ordered.map((entry) => entry.amount).sort((a, b) => a - b);
    const medianAmount = amounts[Math.floor(amounts.length / 2)]!;
    const variation = medianAmount > 0 ? (Math.max(...amounts) - Math.min(...amounts)) / medianAmount : 1;
    if (variation > 0.3) continue;
    const last = ordered[ordered.length - 1]!;
    const recent = ordered.slice(-4);
    const recentAmount = recent[recent.length - 1]!.amount;
    const consistency = Math.max(0, 1 - variation);
    candidates.push({
      merchant: last.description,
      amount: recentAmount,
      currency: last.currency,
      frequency,
      lastPaymentDate: last.transaction_date,
      count: ordered.length,
      confidence: Math.round(Math.min(95, 70 + Math.min(ordered.length - 2, 4) * 4 + consistency * 10)),
    });
  }
  return candidates.sort((a, b) => b.confidence - a.confidence);
}

function money(amount: number, currency: string) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);
}

export function ImportPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [defaultCurrency, setDefaultCurrency] = useState("EUR");
  const [positiveAreExpenses, setPositiveAreExpenses] = useState(true);
  const [preview, setPreview] = useState<ParsedTransaction[]>([]);
  const [saved, setSaved] = useState<ImportedTransaction[]>([]);
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [transactions, currentSubscriptions] = await Promise.all([listImportedTransactions(), listTrackedSubscriptions()]);
      setSaved(transactions);
      setSubscriptions(currentSubscriptions);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de charger les opérations importées.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const candidates = useMemo(() => detectRecurring(saved), [saved]);

  async function handleFile(file?: File) {
    if (!file) return;
    setError(""); setMessage(""); setPreview([]);
    try {
      const text = await file.text();
      const transactions = /\.(ofx|qfx)$/i.test(file.name)
        ? parseOfxTransactions(text, defaultCurrency)
        : parseCsvTransactions(text, positiveAreExpenses, defaultCurrency);
      setPreview(transactions);
      setMessage(transactions.length + " transaction(s) reconnue(s). Vérifie les opérations avant de les enregistrer.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de lire ce fichier.");
    }
  }

  async function importPreview() {
    setBusy(true); setError(""); setMessage("");
    try {
      const inserted = await saveImportedTransactions(preview);
      setPreview([]);
      await refresh();
      setMessage(inserted + " nouvelle(s) opération(s) enregistrée(s). Les doublons ont été ignorés.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "L'import a échoué.");
    } finally { setBusy(false); }
  }

  async function addCandidate(candidate: Candidate) {
    setBusy(true); setError(""); setMessage("");
    try {
      const match = subscriptions.find((sub) => normalize(sub.name) === normalize(candidate.merchant) ||
        normalize(candidate.merchant).includes(normalize(sub.name)) || normalize(sub.name).includes(normalize(candidate.merchant)));
      await saveTrackedSubscription({
        name: match?.name ?? candidate.merchant,
        amount: candidate.amount,
        currency: candidate.currency,
        note: "Suggested from " + candidate.count + " imported transactions. Check the detected billing cycle and renewal date.",
        frequency: candidate.frequency,
        lastPaymentDate: candidate.lastPaymentDate,
      });
      setMessage(candidate.merchant + " a été ajouté ou actualisé dans tes abonnements.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d'ajouter cet abonnement.");
    } finally { setBusy(false); }
  }

  const debitCount = saved.filter((row) => row.direction === "debit").length;

  return (
    <>
      <PageHeader title="Bank import" description="Import a bank export locally, spot recurring payments and review them before adding subscriptions." />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-white/70 p-4"><p className="text-xs text-ink-3">Imported transactions</p><p className="mt-1 text-2xl font-semibold text-ink">{loading ? "…" : saved.length}</p></div>
        <div className="rounded-xl border border-line bg-white/70 p-4"><p className="text-xs text-ink-3">Expenses analysed</p><p className="mt-1 text-2xl font-semibold text-ink">{loading ? "…" : debitCount}</p></div>
        <div className="rounded-xl border border-line bg-white/70 p-4"><p className="text-xs text-ink-3">Recurring patterns</p><p className="mt-1 text-2xl font-semibold text-ink">{loading ? "…" : candidates.length}</p></div>
      </div>
      {error && <p role="alert" className="mb-4 flex gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle className="size-4 shrink-0" />{error}</p>}
      {message && <p role="status" className="mb-4 rounded-xl border border-[#cbded0] bg-[#eff7f0] px-4 py-3 text-sm text-[#24543a]">{message}</p>}
      <Panel title="Import a bank file" description="Supported formats: CSV and OFX/QFX. Your file is read in this browser; the app stores transaction date, label, amount and currency only.">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="block text-[13px] font-medium text-ink">Default currency
            <select value={defaultCurrency} onChange={(event) => setDefaultCurrency(event.target.value)} className="mt-1.5 block h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm">
              <option value="EUR">EUR · €</option><option value="USD">USD · $</option><option value="GBP">GBP · £</option><option value="CHF">CHF</option><option value="CAD">CAD · CA$</option>
            </select>
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-ink-2">
            <input type="checkbox" checked={positiveAreExpenses} onChange={(event) => setPositiveAreExpenses(event.target.checked)} className="size-4 accent-[#203c30]" />
            Positive amounts are expenses
          </label>
          <div className="flex items-end">
            <input ref={inputRef} type="file" accept=".csv,.ofx,.qfx,.txt,text/csv,application/x-ofx" onChange={(event) => void handleFile(event.target.files?.[0])} className="block w-full text-xs text-ink-3 file:mr-3 file:rounded-full file:border-0 file:bg-[#203c30] file:px-4 file:py-2.5 file:text-xs file:font-semibold file:text-white" />
          </div>
        </div>
        <div className="mt-4 rounded-lg bg-[#f2f6f2] px-3 py-3 text-xs leading-5 text-ink-2">
          Confidentialité : n'importe pas de numéros de compte ou de données dont tu n'as pas besoin. Le système ne se connecte pas à ta banque et ne conserve pas le fichier original.
        </div>
        {preview.length > 0 && <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold text-ink">Import preview · {preview.length} rows</h3><button type="button" disabled={busy} onClick={() => void importPreview()} className="inline-flex h-9 items-center gap-2 rounded-full bg-[#203c30] px-4 text-xs font-semibold text-white disabled:opacity-50">{busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Save transactions</button></div>
          <div className="max-h-72 overflow-auto rounded-lg border border-line">
            <table className="w-full min-w-[560px] text-left text-xs"><thead className="sticky top-0 bg-[#edf2ee] text-ink-3"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Description</th><th className="px-3 py-2">Direction</th><th className="px-3 py-2 text-right">Amount</th></tr></thead><tbody className="divide-y divide-line">{preview.slice(0, 100).map((row, index) => <tr key={row.fingerprint + index}><td className="px-3 py-2 whitespace-nowrap">{row.transaction_date}</td><td className="max-w-[230px] truncate px-3 py-2">{row.description}</td><td className="px-3 py-2">{row.direction === "debit" ? "Expense" : "Income"}</td><td className="px-3 py-2 text-right tabular-nums">{money(row.amount, row.currency)}</td></tr>)}</tbody></table>
          </div>
          {preview.length > 100 && <p className="mt-2 text-xs text-ink-3">Preview limited to first 100 rows; all parsed rows will be saved.</p>}
        </div>}
      </Panel>
      <Panel title="Recurring payments detected" description="Patterns are inferred from repeated dates and similar amounts. Check every suggestion before saving." className="mt-6" flush>
        {loading ? <p className="px-5 py-8 text-sm text-ink-3">Analysing transactions…</p> : candidates.length === 0 ? <p className="px-5 py-10 text-center text-sm text-ink-3">No recurring pattern detected yet. Import at least two matching transactions, ideally over multiple billing periods.</p> : (
          <ul className="divide-y divide-line">{candidates.map((candidate) => {
            const already = subscriptions.some((sub) => normalize(sub.name) === normalize(candidate.merchant));
            return <li key={candidate.merchant + candidate.currency} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
              <span className="inline-grid size-9 shrink-0 place-items-center rounded-xl bg-[#e8f1eb] text-[#285c40]"><RefreshCw className="size-4" /></span>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{candidate.merchant}</p><p className="mt-0.5 text-xs text-ink-3">{candidate.count} payments · {candidate.frequency} · last payment {candidate.lastPaymentDate}</p></div>
              <div className="text-right"><p className="text-sm font-semibold tabular-nums text-ink">{money(candidate.amount, candidate.currency)}</p><p className="text-[11px] text-ink-3">{candidate.confidence}% pattern confidence</p></div>
              <button type="button" disabled={busy} onClick={() => void addCandidate(candidate)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-white px-3 text-xs font-semibold text-ink hover:bg-[#eff5f0] disabled:opacity-40">{already ? "Update subscription" : "Add subscription"}</button>
            </li>;
          })}</ul>
        )}
      </Panel>
    </>
  );
}
