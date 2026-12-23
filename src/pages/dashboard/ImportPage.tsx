import { useCallback, useEffect, useMemo, useState, type DragEvent } from "react";
import { FileUp } from "lucide-react";
import { SubscriptionLogo } from "../../components/dashboard/subscriptionLogos";
import { Empty, Field, Headline, Row, Rows, Section, ToolPage, inkButton, inputStyle, lineButton, quietButton, showDate, useText } from "../../components/tools/kit";
import { listTrackedSubscriptions, saveTrackedSubscription } from "../../services/subscriptionService";
import { createSubscriptionPriceChangeAlert } from "../../services/notificationService";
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

function money(amount: number, currency: string, language: "en" | "fr") {
  return new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency }).format(amount);
}

export function ImportPage() {
  const { language, text } = useText();
  const cycleName = (value: Candidate["frequency"]) => text(({ weekly: "every week", monthly: "every month", quarterly: "every 3 months", yearly: "every year" } as const)[value], ({ weekly: "chaque semaine", monthly: "chaque mois", quarterly: "tous les 3 mois", yearly: "chaque année" } as const)[value]);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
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
      setError(cause instanceof Error ? cause.message : text("Unable to load imported transactions.", "Impossible de charger les opérations importées."));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const candidates = useMemo(() => detectRecurring(saved), [saved]);

  // Read again when an option changes: the currency and the sign of the amounts decide what each line means.
  useEffect(() => {
    if (!file) return;
    let active = true;
    setError(""); setMessage("");
    void file.text()
      .then((content) => /\.(ofx|qfx)$/i.test(file.name) ? parseOfxTransactions(content, defaultCurrency) : parseCsvTransactions(content, positiveAreExpenses, defaultCurrency))
      .then((transactions) => {
        if (!active) return;
        setPreview(transactions);
        if (!transactions.length) setError(text("No payment was found in this file.", "Aucune opération n’a été trouvée dans ce fichier."));
      })
      .catch((cause) => { if (active) { setPreview([]); setError(cause instanceof Error ? cause.message : text("Unable to read this file.", "Impossible de lire ce fichier.")); } });
    return () => { active = false; };
  }, [file, defaultCurrency, positiveAreExpenses]);

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  }

  const forget = () => { setFile(null); setPreview([]); setError(""); };

  async function importPreview() {
    setBusy(true); setError(""); setMessage("");
    try {
      const inserted = await saveImportedTransactions(preview);
      setPreview([]);
      setFile(null);
      await refresh();
      setMessage(inserted === 0 ? text("Nothing new: these payments were already imported.", "Rien de nouveau : ces opérations étaient déjà importées.") : text(`${inserted} new ${inserted === 1 ? "payment" : "payments"} imported.`, inserted === 1 ? "1 nouvelle opération importée." : `${inserted} nouvelles opérations importées.`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : text("Import failed.", "L’import a échoué."));
    } finally { setBusy(false); }
  }

  async function addCandidate(candidate: Candidate) {
    setBusy(true); setError(""); setMessage("");
    try {
      const match = subscriptions.find((sub) => normalize(sub.name) === normalize(candidate.merchant) ||
        normalize(candidate.merchant).includes(normalize(sub.name)) || normalize(sub.name).includes(normalize(candidate.merchant)));
      const previousAmount = match && match.currency.toUpperCase() === candidate.currency.toUpperCase()
        ? match.amount
        : null;
      const saved = await saveTrackedSubscription({
        name: match?.name ?? candidate.merchant,
        amount: candidate.amount,
        currency: candidate.currency,
        note: text("Suggested from " + candidate.count + " imported transactions. Check the detected billing cycle and renewal date.", "Suggéré à partir de " + candidate.count + " opérations importées. Vérifiez la fréquence de facturation détectée et la date de renouvellement."),
        frequency: candidate.frequency,
        lastPaymentDate: candidate.lastPaymentDate,
      });
      if (match && previousAmount !== null && previousAmount !== candidate.amount) {
        try {
          await createSubscriptionPriceChangeAlert({
            subscriptionId: saved.subscription.id,
            serviceName: match.name,
            previousAmount,
            newAmount: candidate.amount,
            currency: candidate.currency,
            detectedOn: candidate.lastPaymentDate,
          });
        } catch {
          // A notification failure must not undo the subscription update from the imported statement.
        }
      }
      setMessage(candidate.merchant + text(" was added or updated in your subscriptions.", " a été ajouté ou actualisé dans vos abonnements."));
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : text("Unable to add this subscription.", "Impossible d’ajouter cet abonnement."));
    } finally { setBusy(false); }
  }

  const latest = saved.reduce((last, row) => row.transaction_date > last ? row.transaction_date : last, "");
  const isTable = file && !/\.(ofx|qfx)$/i.test(file.name);

  return (
    <ToolPage title={text("Bank import", "Import bancaire")} description={text("Give us a file from your bank: we find the payments that come back.", "Donnez-nous un fichier de votre banque : nous trouvons les paiements qui reviennent.")} loading={loading} error={error} message={message}>
      {saved.length > 0 && !file && (
        <Headline label={text("Recurring payments found", "Paiements récurrents trouvés")} value={String(candidates.length)} note={text(`Last payment read: ${showDate(latest, language)}`, `Dernière opération lue : ${showDate(latest, language)}`)}
          others={[{ label: text("Payments imported", "Opérations importées"), value: String(saved.length) }]} />
      )}

      {!file ? (
        <label onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}
          className={`mt-8 grid cursor-pointer justify-items-center rounded-[22px] border-[1.5px] border-dashed px-6 py-12 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${dragging ? "border-[var(--cb-text)] bg-[var(--cb-well)]" : "border-[var(--cb-line-2)] hover:border-[var(--cb-muted)] hover:bg-[var(--cb-well)]"}`}>
          <input type="file" accept=".csv,.ofx,.qfx,.txt,text/csv,application/x-ofx" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="sr-only" />
          <FileUp size={26} strokeWidth={1.7} aria-hidden="true" />
          <span className="mt-4 text-[18px] font-semibold tracking-[-.02em]">{text("Choose a file, or drop it here", "Choisissez un fichier, ou déposez-le ici")}</span>
          <span className="cb-muted mt-1.5 max-w-[52ch] text-[15px] leading-6">{text("CSV, OFX or QFX, downloaded from your bank’s website. The file stays on your device: only the date, label, amount and currency are saved.", "CSV, OFX ou QFX, à télécharger sur le site de votre banque. Le fichier reste sur votre appareil : seuls la date, le libellé, le montant et la devise sont enregistrés.")}</span>
        </label>
      ) : (
        <Section title={file.name} hint={preview.length ? text(`${preview.length} payments read. Check them before importing.`, `${preview.length} opérations lues. Vérifiez-les avant d’importer.`) : undefined}
          action={<span className="flex gap-1.5"><button type="button" disabled={busy} onClick={forget} className={quietButton}>{text("Change file", "Changer de fichier")}</button>{preview.length > 0 && <button type="button" disabled={busy} onClick={() => void importPreview()} className={inkButton}>{busy ? text("Importing…", "Import en cours…") : text("Import", "Importer")}</button>}</span>}>
          <div className="mb-6 mt-5 grid items-end gap-x-6 gap-y-4 sm:grid-cols-[200px_1fr]">
            <Field label={text("Default currency", "Devise par défaut")}><select value={defaultCurrency} onChange={(event) => setDefaultCurrency(event.target.value)} className={inputStyle}>{["EUR", "USD", "GBP", "CHF", "CAD"].map((code) => <option key={code}>{code}</option>)}</select></Field>
            {isTable && <label className="flex min-h-12 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" checked={positiveAreExpenses} onChange={(event) => setPositiveAreExpenses(event.target.checked)} className="size-5 shrink-0 accent-[var(--cb-text)]" />{text("Amounts without a minus sign are expenses", "Les montants sans signe moins sont des dépenses")}</label>}
          </div>
          {preview.length > 0 && <>
            <div className="cb-scroll max-h-[380px] overflow-auto border-y border-[var(--cb-line-2)]">
              <table className="w-full min-w-[520px] border-collapse text-left text-[14.5px]">
                <thead className="sticky top-0 bg-[var(--cb-bg)]"><tr>{[text("Date", "Date"), text("Label", "Libellé"), text("Type", "Type"), text("Amount", "Montant")].map((name, index) => <th key={name} scope="col" className={`cb-muted py-2.5 pr-4 font-medium last:pr-1 ${index === 3 ? "text-right" : ""}`}>{name}</th>)}</tr></thead>
                <tbody>{preview.slice(0, 100).map((row, index) => <tr key={row.fingerprint + index} className="border-t border-[var(--cb-line)]"><td className="cb-muted whitespace-nowrap py-2.5 pr-4">{showDate(row.transaction_date, language, { day: "numeric", month: "short", year: "numeric" })}</td><td className="max-w-[300px] truncate py-2.5 pr-4 font-semibold">{row.description}</td><td className="cb-muted py-2.5 pr-4">{row.direction === "debit" ? text("Expense", "Dépense") : text("Income", "Revenu")}</td><td className="whitespace-nowrap py-2.5 pr-1 text-right">{money(row.amount, row.currency, language)}</td></tr>)}</tbody>
              </table>
            </div>
            {preview.length > 100 && <p className="cb-muted mt-3 text-[14px]">{text("The first 100 are shown. All of them will be imported.", "Les 100 premières sont affichées. Toutes seront importées.")}</p>}
          </>}
        </Section>
      )}

      {saved.length > 0 && !file && (
        <Section title={text("Payments that come back", "Les paiements qui reviennent")} hint={candidates.length ? text("Found from similar dates and amounts. Check each one before adding it.", "Repérés grâce à des dates et des montants proches. Vérifiez chacun avant de l’ajouter.") : undefined}>
          {candidates.length === 0 ? <Empty title={text("None found yet", "Aucun pour le moment")}>{text("At least two similar payments are needed. Import several months to find more.", "Il faut au moins deux paiements semblables. Importez plusieurs mois pour en trouver davantage.")}</Empty> : (
            <Rows>{candidates.map((candidate) => {
              const already = subscriptions.some((sub) => normalize(sub.name) === normalize(candidate.merchant));
              return (
                <Row key={candidate.merchant + candidate.currency} leading={<SubscriptionLogo name={normalizeMerchant(candidate.merchant)} className="!h-12 !w-12 !rounded-[14px]" />} title={candidate.merchant}
                  meta={text(`${candidate.count} payments, last on ${showDate(candidate.lastPaymentDate, language)}`, `${candidate.count} paiements, le dernier le ${showDate(candidate.lastPaymentDate, language)}`)}
                  value={money(candidate.amount, candidate.currency, language)} valueMeta={cycleName(candidate.frequency)}>
                  <button type="button" disabled={busy} onClick={() => void addCandidate(candidate)} className={lineButton}>{already ? text("Update", "Actualiser") : text("Add", "Ajouter")}</button>
                </Row>
              );
            })}</Rows>
          )}
        </Section>
      )}
    </ToolPage>
  );
}
