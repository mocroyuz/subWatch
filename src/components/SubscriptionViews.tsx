import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, CalendarDays, Pencil, Plus, Search, Trash2, BadgeCheck, ExternalLink } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { SubscriptionLogo } from "./dashboard/subscriptionLogos";
import { DailyBars, PaidProgress, Segmented, UpcomingPayments } from "./subscriptions/PaymentParts";
import { Calendar } from "./ui/Calendar";
import type { TrackedSubscription } from "../types";
import { listAlternativeSuggestions, saveAlternativeSuggestion, type AlternativeSuggestion, type BillCycle } from "../services/financeService";

interface ViewProps {
  language?: "en" | "fr";
  subscriptions: TrackedSubscription[];
  loading: boolean;
  onAdd: () => void;
  onSetRenewal: (id: string, date: string | null) => void;
}

/* ── Dates & money ──────────────────────────────────────────────────────── */
const CYCLE_LABEL: Record<TrackedSubscription["frequency"], string> = {
  weekly: "Weekly", monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly", one_time: "One-time",
};
const PER_MONTH: Record<TrackedSubscription["frequency"], number> = {
  weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, one_time: 0,
};
const STEP_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 } as const;

const money = (n: number, currency: string, language: "en" | "fr" = "en") => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency }).format(n);
const shortDate = (d: Date, language: "en" | "fr" = "en") => d.toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseISO = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};
const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};
const isBilled = (s: TrackedSubscription) => s.status === "active" || s.status === "trial";

/** Charge dates from `anchor`, one per billing cycle, up to `to`. */
function series(anchorISO: string, frequency: TrackedSubscription["frequency"], to: Date): Date[] {
  const anchor = parseISO(anchorISO);
  const out: Date[] = [];
  for (let k = 0; k < 2000; k++) {
    let date: Date;
    if (frequency === "one_time") date = anchor;
    else if (frequency === "weekly") date = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + 7 * k);
    else {
      // Keep the anchor day, clamped to short months (31 Jan → 28 Feb → 31 Mar).
      const month = anchor.getMonth() + STEP_MONTHS[frequency] * k;
      const last = new Date(anchor.getFullYear(), month + 1, 0).getDate();
      date = new Date(anchor.getFullYear(), month, Math.min(anchor.getDate(), last));
    }
    if (date > to) break;
    out.push(date);
    if (frequency === "one_time") break;
  }
  return out;
}

/**
 * Charges between `from` and `to`. History starts at the last payment the user reported;
 * nothing earlier is invented. A next date set by hand takes over the schedule from that day.
 */
function chargesBetween(sub: TrackedSubscription, from: Date, to: Date): Date[] {
  const { lastPaymentDate: last, nextRenewal: next, frequency } = sub;
  let dates: Date[] = [];
  if (next) {
    const today = startOfToday();
    const limit = parseISO(next) < today ? parseISO(next) : today;
    const before = last ? series(last, frequency, limit).filter((d) => d < limit) : [];
    dates = [...before, ...series(next, frequency, to)];
  } else if (last) dates = series(last, frequency, to);
  return dates.filter((d) => d >= from && d <= to);
}

/** A charge is paid once its day has gone by, or when it is the payment the user reported. */
const isPaid = (sub: TrackedSubscription, date: string) => date < iso(startOfToday()) || date === sub.lastPaymentDate;

function nextCharge(sub: TrackedSubscription): Date | null {
  const today = startOfToday();
  const end = new Date(today.getFullYear() + 2, today.getMonth(), today.getDate());
  return chargesBetween(sub, today, end).find((d) => !isPaid(sub, iso(d))) ?? null;
}

/** Sums per currency: different currencies are never added together. */
function totals(items: { amount: number; currency: string }[], language: "en" | "fr" = "en") {
  const sums = new Map<string, number>();
  for (const item of items) sums.set(item.currency, (sums.get(item.currency) ?? 0) + item.amount);
  return sums.size ? [...sums].map(([currency, amount]) => money(amount, currency, language)).join(" + ") : money(0, "EUR", language);
}

function RenewalInput({ sub, onSetRenewal, language = "en" }: { sub: TrackedSubscription; onSetRenewal: ViewProps["onSetRenewal"]; language?: "en" | "fr" }) {
  const text = (english: string, french: string) => language === "fr" ? french : english;
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number; maxHeight: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const next = nextCharge(sub);
  const shown = next ? iso(next) : sub.nextRenewal ?? "";
  const label = shown
    ? parseISO(shown).toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric" })
    : text("Choose date", "Choisir une date");
  const popupId = `renewal-calendar-${sub.id}`;

  useLayoutEffect(() => {
    if (!calendarOpen) return;

    const updatePosition = () => {
      const anchor = buttonRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const width = Math.min(380, window.innerWidth - 24);
      const estimatedHeight = 420;
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const maxHeight = Math.max(220, window.innerHeight - 24);
      let top: number;

      if (spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove) {
        top = Math.min(rect.bottom + 8, window.innerHeight - Math.min(estimatedHeight, maxHeight) - 12);
      } else {
        top = Math.max(12, rect.top - Math.min(estimatedHeight, maxHeight) - 8);
      }

      const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
      setPosition({ top, left, maxHeight });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    document.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("scroll", updatePosition, true);
    };
  }, [calendarOpen]);

  useLayoutEffect(() => {
    if (!calendarOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || popupRef.current?.contains(target)) return;
      setCalendarOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCalendarOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [calendarOpen]);

  const portalTarget = typeof document !== "undefined"
    ? document.querySelector(".subscription-management") ?? document.querySelector(".cb") ?? document.body
    : null;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={text(`Choose next renewal date for ${sub.name}`, `Choisir la prochaine date de renouvellement pour ${sub.name}`)}
        aria-expanded={calendarOpen}
        aria-controls={popupId}
        aria-haspopup="dialog"
        onClick={() => setCalendarOpen((open) => !open)}
        className="cb-btn inline-flex !h-9 !w-[168px] items-center justify-between gap-2 !rounded-xl !px-3 text-left !text-[11.5px]"
      >
        <span className="truncate">{label}</span>
        <CalendarDays size={14} className="shrink-0 cb-faint" aria-hidden="true" />
      </button>
      {calendarOpen && position && portalTarget && createPortal(
        <div
          ref={popupRef}
          id={popupId}
          role="dialog"
          aria-label={text(`Next renewal date for ${sub.name}`, `Prochaine date de renouvellement pour ${sub.name}`)}
          className="cb-float fixed z-[9999] text-[var(--cb-text)] w-[min(380px,calc(100vw-24px))] overflow-y-auto rounded-[18px] p-2"
          style={{
            top: position.top,
            left: position.left,
            maxHeight: position.maxHeight,
          }}
        >
          <Calendar
            value={shown}
            onChange={(date) => {
              onSetRenewal(sub.id, date);
              setCalendarOpen(false);
            }}
            minDate="2000-01-01"
            maxDate="9999-12-31"
            language={language}
          />
        </div>,
        portalTarget,
      )}
    </div>
  );
}

/* ── Subscriptions ──────────────────────────────────────────────────────── */
type Filter = "all" | "active" | "paused" | "cancelled";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "paused", label: "Paused" },
  { id: "cancelled", label: "Cancelled" },
];

function sumByCurrency(items: { amount: number; currency: string }[]) {
  const sums = new Map<string, number>();
  for (const item of items) {
    sums.set(item.currency, (sums.get(item.currency) ?? 0) + item.amount);
  }
  return sums;
}

function AlternativesSection({ subscriptions, language }: { subscriptions: TrackedSubscription[]; language?: "en" | "fr" }) {
  const lang = language ?? "en";
  const text = (english: string, french: string) => lang === "fr" ? french : english;
  const cycleName = (cycle: BillCycle) => text(
    ({ weekly: "Weekly", monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly" } as const)[cycle],
    ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel" } as const)[cycle],
  );
  const [suggestions, setSuggestions] = useState<AlternativeSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [subscriptionId, setSubscriptionId] = useState("");
  const [providerName, setProviderName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [cycle, setCycle] = useState<BillCycle>("monthly");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [score, setScore] = useState("80");
  const [notes, setNotes] = useState("");
  const [sourceChecked, setSourceChecked] = useState(false);

  const refresh = async () => {
    try {
      setError("");
      const rows = await listAlternativeSuggestions();
      setSuggestions(rows);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : text("Unable to load alternatives.", "Impossible de charger les alternatives."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    listAlternativeSuggestions()
      .then((rows) => { if (alive) setSuggestions(rows); })
      .catch((cause) => { if (alive) setError(cause instanceof Error ? cause.message : text("Unable to load alternatives.", "Impossible de charger les alternatives.")); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!subscriptionId && subscriptions[0]) {
      setSubscriptionId(subscriptions[0].id);
      setCurrency(subscriptions[0].currency);
    }
  }, [subscriptionId, subscriptions]);

  const selected = subscriptions.find((sub) => sub.id === subscriptionId);
  const grouped = useMemo(() => suggestions.reduce<Record<string, AlternativeSuggestion[]>>((acc, item) => {
    (acc[item.subscription_id] ??= []).push(item);
    return acc;
  }, {}), [suggestions]);

  function selectSubscription(value: string) {
    setSubscriptionId(value);
    const sub = subscriptions.find((item) => item.id === value);
    if (sub) setCurrency(sub.currency);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await saveAlternativeSuggestion({
        subscriptionId: selected.id,
        providerName,
        estimatedAmount: Number(amount.replace(",", ".")),
        currency,
        billingCycle: cycle,
        websiteUrl,
        compatibilityScore: Number(score),
        notes,
        sourceChecked,
      });
      setProviderName("");
      setAmount("");
      setWebsiteUrl("");
      setNotes("");
      setSourceChecked(false);
      setOpen(false);
      setMessage(text("Alternative saved. Its price is user-supplied and is not monitored automatically.", "Alternative enregistrée. Son prix est fourni par vos soins et n’est pas suivi automatiquement."));
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : text("Unable to save this alternative.", "Impossible d’enregistrer cette alternative."));
    } finally {
      setBusy(false);
    }
  }

  const fieldClass = "mt-1.5 h-10 w-full rounded-xl border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] px-3 text-[12px] text-[var(--cb-text)] outline-none placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-text)]";
  const baseMonthly = (sub: TrackedSubscription) => sub.amount * PER_MONTH[sub.frequency];
  const alternativeMonthly = (item: AlternativeSuggestion) => (item.estimated_amount ?? 0) * ({ weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 } as const)[item.billing_cycle];

  return (
    <section className="cb-pane min-w-0 overflow-hidden p-4 sm:p-5" aria-labelledby="alternatives-section-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="alternatives-section-title" className="text-[15px] font-semibold tracking-[-0.02em]">{text("Cheaper alternatives", "Alternatives moins chères")}</h2>
        </div>
        <button type="button" onClick={() => setOpen((value) => !value)} disabled={!subscriptions.length} className="cb-btn cb-btn-ink !h-9 !px-3 text-[11.5px] disabled:cursor-not-allowed disabled:opacity-40">
          <Plus size={14} aria-hidden="true" /> {text("Add alternative", "Ajouter une alternative")}
        </button>
      </header>

      {error && <p role="alert" className="mt-3 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-[11.5px] text-red-500">{error}</p>}
      {message && <p role="status" className="mt-3 rounded-xl border border-[var(--cb-line-2)] bg-[var(--cb-well)] px-3.5 py-2.5 text-[11.5px] text-[var(--cb-text)]">{message}</p>}

      {open && (
        <form onSubmit={(event) => void submit(event)} className="mt-4 grid gap-3 rounded-xl border border-[var(--cb-line)] bg-[var(--cb-well)] p-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <p className="cb-muted text-[11px] leading-5 sm:col-span-2 lg:col-span-3">{text("Prices are entered by you. The source link and check option record your own review; Banana Sub does not independently verify or automatically refresh these prices.", "Les prix sont saisis par vous. Le lien et l’option de vérification enregistrent votre propre contrôle ; Banana Sub ne vérifie pas les prix de manière indépendante et ne les actualise pas automatiquement.")}</p>
          <label className="cb-muted text-[11px] font-semibold sm:col-span-2 lg:col-span-3">{text("Subscription to compare", "Abonnement à comparer")}
            <select required value={subscriptionId} onChange={(event) => selectSubscription(event.target.value)} className={fieldClass}>
              {subscriptions.map((sub) => <option key={sub.id} value={sub.id}>{sub.name} · {money(sub.amount, sub.currency, lang)}</option>)}
            </select>
          </label>
          <label className="cb-muted text-[11px] font-semibold">{text("Alternative provider", "Fournisseur alternatif")}
            <input required value={providerName} onChange={(event) => setProviderName(event.target.value)} className={fieldClass} placeholder={text("Provider name", "Nom du fournisseur")} />
          </label>
          <label className="cb-muted text-[11px] font-semibold">{text("Price", "Prix")}
            <input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className={fieldClass} placeholder={lang === "fr" ? "0,00" : "0.00"} />
          </label>
          <label className="cb-muted text-[11px] font-semibold">{text("Currency", "Devise")}
            <select value={currency} onChange={(event) => setCurrency(event.target.value)} className={fieldClass}><option>EUR</option><option>USD</option><option>GBP</option><option>CHF</option><option>CAD</option></select>
          </label>
          <label className="cb-muted text-[11px] font-semibold">{text("Billing cycle", "Fréquence de facturation")}
            <select value={cycle} onChange={(event) => setCycle(event.target.value as BillCycle)} className={fieldClass}><option value="weekly">{text("Weekly", "Hebdomadaire")}</option><option value="monthly">{text("Monthly", "Mensuel")}</option><option value="quarterly">{text("Quarterly", "Trimestriel")}</option><option value="yearly">{text("Yearly", "Annuel")}</option></select>
          </label>
          <label className="cb-muted text-[11px] font-semibold">{text("Compatibility (0–100)", "Compatibilité (0–100)")}
            <input type="number" min="0" max="100" value={score} onChange={(event) => setScore(event.target.value)} className={fieldClass} />
          </label>
          <label className="cb-muted text-[11px] font-semibold sm:col-span-2 lg:col-span-3">{text("Official pricing page or provider website", "Page officielle des tarifs ou site du fournisseur")}
            <input required type="url" value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} placeholder="https://…" className={fieldClass} />
          </label>
          <label className="cb-muted flex items-start gap-2 text-[10.5px] leading-5 sm:col-span-2 lg:col-span-3"><input type="checkbox" checked={sourceChecked} onChange={(event) => setSourceChecked(event.target.checked)} className="mt-1 size-4 accent-current" />{text("I checked this price on the linked website myself. This records my check, not an independent verification by Banana Sub.", "J’ai vérifié ce prix moi-même sur le site lié. Cela enregistre ma vérification, sans constituer une validation indépendante de Banana Sub.")}</label>
          <label className="cb-muted text-[11px] font-semibold sm:col-span-2 lg:col-span-3">{text("Notes", "Notes")}
            <textarea rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] px-3 py-2 text-[12px] text-[var(--cb-text)] outline-none focus:border-[var(--cb-text)]" placeholder={text("Features, restrictions, conditions…", "Fonctionnalités, restrictions, conditions…")} />
          </label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <button disabled={busy || !selected} className="cb-btn cb-btn-ink !h-9 !px-4 text-[11.5px] disabled:opacity-40">{busy ? text("Saving…", "Enregistrement…") : text("Save alternative", "Enregistrer l’alternative")}</button>
            <button type="button" onClick={() => setOpen(false)} className="cb-btn !h-9 !px-4 text-[11.5px]">{text("Cancel", "Annuler")}</button>
          </div>
        </form>
      )}

      {loading || !suggestions.length ? (
        <p className="cb-muted mt-2 text-[12px]">
          {loading
            ? text("Loading alternatives…", "Chargement des alternatives…")
            : !subscriptions.length
              ? text("Add a subscription first to compare alternatives.", "Ajoutez d’abord un abonnement pour comparer des alternatives.")
              : text("None saved yet. Add one with its price and source.", "Aucune pour l’instant. Ajoutez-en une avec son prix et sa source.")}
        </p>
      ) : (
        <div className="mt-4 grid min-w-0 gap-3 lg:grid-cols-2">
          {subscriptions.filter((sub) => grouped[sub.id]?.length).map((sub) => (
            <article key={sub.id} className="min-w-0 rounded-xl border border-[var(--cb-line)] bg-[var(--cb-glass-2)]">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--cb-line)] px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <SubscriptionLogo name={sub.name} className="size-8 shrink-0 rounded-[9px]" />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold">{sub.name}</p>
                    <p className="cb-faint mt-0.5 truncate text-[10px]">{text("Current price", "Prix actuel")} : {money(sub.amount, sub.currency, lang)} · {text(CYCLE_LABEL[sub.frequency], ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel", one_time: "Unique" } as const)[sub.frequency])}</p>
                  </div>
                </div>
              </div>
              <ul className="m-0 list-none divide-y divide-[var(--cb-line)] p-0">
                {(grouped[sub.id] ?? []).map((item) => {
                  const comparable = item.currency === sub.currency;
                  const saving = comparable ? baseMonthly(sub) - alternativeMonthly(item) : null;
                  return (
                    <li key={item.id} className="px-3.5 py-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-semibold">{item.provider_name}</p>
                          <p className="cb-faint mt-1 text-[10px]">{item.compatibility_score ?? "—"}% {text("compatibility", "de compatibilité")} · {cycleName(item.billing_cycle)}</p>
                          {item.notes && <p className="cb-muted mt-1.5 text-[10.5px]">{item.notes}</p>}
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[12px] font-semibold tabular-nums">{item.estimated_amount === null ? text("Price unavailable", "Prix indisponible") : money(item.estimated_amount, item.currency, lang)}</p>
                          {saving === null ? <p className="cb-faint mt-1 text-[9.5px]">{text("Different currency", "Devise différente")}</p> : <p className="cb-muted mt-1 text-[9.5px]">{saving > 0 ? text("Save ", "Économisez ") + money(saving, sub.currency, lang) + text("/month", "/mois") : text("No monthly saving at this price", "Aucune économie mensuelle à ce prix")}</p>}
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="cb-faint inline-flex items-center gap-1 text-[9.5px]">{item.source_checked_at ? <><BadgeCheck className="size-3" aria-hidden="true" /> {text("Checked by you on", "Vérifié par vous le")} {new Date(item.source_checked_at).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB")}</> : text("Source not checked by you", "Source non vérifiée par vous")}</span>
                        <a href={item.source_url ?? item.website_url ?? "#"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--cb-text)] hover:underline">{text("Open source", "Ouvrir la source")} <ExternalLink className="size-3" aria-hidden="true" /></a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      )}
      {suggestions.length > 0 && <p className="cb-faint mt-3 text-[11px]">{text("Prices are entered by you. Banana Sub does not verify or refresh them.", "Prix saisis par vous : Banana Sub ne les vérifie pas et ne les actualise pas.")}</p>}
    </section>
  );
}

export function SubscriptionsView({ language, subscriptions, loading, onAdd, onSetRenewal, onEdit, onDelete }: ViewProps & {
  onEdit: (sub: TrackedSubscription) => void;
  onDelete: (sub: TrackedSubscription) => void;
}) {
  const text = (english: string, french: string) => language === "fr" ? french : english;
  const [period, setPeriod] = useState<"thisMonth" | "lastMonth" | "7days">("thisMonth");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const today = startOfToday();
  const billed = subscriptions.filter(isBilled);
  const recurring = billed.filter((sub) => sub.frequency !== "one_time");
  const monthlyByCurrency = sumByCurrency(
    recurring.map((sub) => ({
      amount: sub.amount * PER_MONTH[sub.frequency],
      currency: sub.currency,
    })),
  );
  const upcoming = billed.flatMap((sub) => {
    const date = nextCharge(sub);
    return date ? [{ id: sub.id, name: sub.name, amount: sub.amount, currency: sub.currency, date }] : [];
  });

  const filterCount = (id: Filter) => {
    if (id === "all") return subscriptions.length;
    return subscriptions.filter((sub) =>
      id === "active" ? isBilled(sub) : sub.status === id,
    ).length;
  };

  const matchesFilter = (sub: TrackedSubscription) =>
    filter === "all" ||
    (filter === "active" ? isBilled(sub) : sub.status === filter);

  const needle = query.trim().toLowerCase();
  const shown = subscriptions
    .filter((sub) => matchesFilter(sub))
    .filter((sub) =>
      [sub.name, sub.note, text(CYCLE_LABEL[sub.frequency], ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel", one_time: "Unique" } as const)[sub.frequency]), sub.status]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    )
    .sort((a, b) => {
      const aDate = isBilled(a) ? nextCharge(a)?.getTime() ?? Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER;
      const bDate = isBilled(b) ? nextCharge(b)?.getTime() ?? Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER;
      return aDate - bDate || a.name.localeCompare(b.name);
    });

  const periodStart = period === "thisMonth"
    ? new Date(today.getFullYear(), today.getMonth(), 1)
    : period === "lastMonth"
      ? new Date(today.getFullYear(), today.getMonth() - 1, 1)
      : today;
  const periodEnd = period === "thisMonth"
    ? new Date(today.getFullYear(), today.getMonth() + 1, 0)
    : period === "lastMonth"
      ? new Date(today.getFullYear(), today.getMonth(), 0)
      : new Date(today.getFullYear(), today.getMonth(), today.getDate() + 6);
  const periodDays = Array.from({ length: daysBetween(periodStart, periodEnd) + 1 }, (_, index) =>
    new Date(periodStart.getFullYear(), periodStart.getMonth(), periodStart.getDate() + index));
  const periodPayments = billed
    .flatMap((sub) => chargesBetween(sub, periodStart, periodEnd).map((date) => ({
      sub,
      date,
      paid: isPaid(sub, iso(date)),
    })))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const periodGroups = [...new Set(periodPayments.map(({ sub }) => sub.currency))].map((currency) => {
    const payments = periodPayments.filter((item) => item.sub.currency === currency);
    return {
      currency,
      total: payments.reduce((sum, item) => sum + item.sub.amount, 0),
      daily: periodDays.map((date) => payments
        .filter((item) => iso(item.date) === iso(date))
        .reduce((sum, item) => sum + item.sub.amount, 0)),
    };
  });

  const missingDates = recurring.filter((sub) => !nextCharge(sub));
  const periodHeading = period === "thisMonth"
    ? text("Payments this month", "Paiements ce mois-ci")
    : period === "lastMonth"
      ? text("Payments last month", "Paiements du mois dernier")
      : text("Payments in the next 7 days", "Paiements dans les 7 prochains jours");
  const PER_PERIOD: Record<TrackedSubscription["frequency"], string> = {
    weekly: text("per week", "par semaine"),
    monthly: text("per month", "par mois"),
    quarterly: text("per quarter", "par trimestre"),
    yearly: text("per year", "par an"),
    one_time: text("one-time", "paiement unique"),
  };
  return (
    <div className="flex min-w-0 flex-col gap-5 pb-2">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.045em] max-sm:text-[25px]">{text("Subscriptions", "Abonnements")}</h1>
        <button type="button" onClick={onAdd} className="cb-btn cb-btn-ink !h-10 !px-4">
          <Plus size={16} aria-hidden="true" />
          {text("Add subscription", "Ajouter un abonnement")}
        </button>
      </header>

      <section data-onboarding-target="subscriptions-summary" className="cb-pane min-w-0 p-4 sm:p-5" aria-label={text("Subscription payment overview", "Vue d’ensemble des paiements d’abonnement")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="cb-muted text-[12px] font-semibold">{periodHeading}</h2>
            <p className="mt-2 text-[clamp(30px,4vw,42px)] font-semibold leading-none tracking-[-0.055em] tabular-nums">
              {totals(periodPayments.map(({ sub }) => ({ amount: sub.amount, currency: sub.currency })), language)}
            </p>
            {monthlyByCurrency.size > 0 && (
              <p className="cb-faint mt-2 text-[12px]">
                {text("Your recurring subscriptions average", "Vos abonnements récurrents coûtent en moyenne")} {[...monthlyByCurrency].map(([currency, amount]) => money(amount, currency, language)).join(" + ")} {text("a month.", "par mois.")}
              </p>
            )}
          </div>
          <Segmented
            label={text("Payment period", "Période des paiements")}
            value={period}
            onChange={setPeriod}
            options={[
              { id: "thisMonth", label: text("This month", "Ce mois-ci") },
              { id: "lastMonth", label: text("Last month", "Mois dernier") },
              { id: "7days", label: text("7 days", "7 jours") },
            ]}
          />
        </div>

        {periodPayments.length === 0 ? (
          <p className="cb-muted mt-5 text-[12px]">{text("No payments in this period.", "Aucun paiement sur cette période.")}</p>
        ) : (
          <>
            <PaidProgress language={language} payments={periodPayments.map(({ sub, paid }) => ({ amount: sub.amount, currency: sub.currency, paid }))} />
            {periodGroups.map((group) => (
              <DailyBars key={`${period}-${group.currency}`} days={periodDays} amounts={group.daily} currency={group.currency} language={language} />
            ))}
          </>
        )}

        <UpcomingPayments items={upcoming} language={language} />
      </section>

      {missingDates.length > 0 && (
        <aside className="flex flex-wrap items-center gap-2 px-1" aria-label={text("Subscriptions missing payment dates", "Abonnements sans date de paiement")}>
          <p className="cb-muted text-[12px]">{text("No payment date yet, so left out of the forecast:", "Sans date de paiement, donc absents des prévisions :")}</p>
          {missingDates.map((sub) => (
            <button key={sub.id} type="button" onClick={() => onEdit(sub)} className="cb-btn !h-8 !px-3 !text-[12px]">
              {sub.name}<Pencil size={11} aria-hidden="true" />
            </button>
          ))}
        </aside>
      )}

      <section className="cb-pane min-w-0 overflow-hidden" aria-labelledby="subscription-list-title">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cb-line)] px-4 py-4 sm:px-5">
          <h2 id="subscription-list-title" className="sr-only">{text("All subscriptions", "Tous les abonnements")}</h2>
          <div className="cb-noscroll max-w-full overflow-x-auto">
            <Segmented
              label={text("Filter by subscription status", "Filtrer par statut d’abonnement")}
              value={filter}
              onChange={setFilter}
              options={FILTERS.map((item) => ({
                id: item.id,
                label: text(item.label, ({ all: "Tous", active: "Actifs", paused: "En pause", cancelled: "Résiliés" } as const)[item.id]),
                count: filterCount(item.id),
              }))}
            />
          </div>
          <label className="relative block w-full sm:w-[250px]">
            <Search size={14} className="cb-faint pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={text("Search subscriptions", "Rechercher un abonnement")}
              aria-label={text("Search subscriptions", "Rechercher un abonnement")}
              className="h-10 w-full rounded-xl border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] pl-9 pr-3 text-[12px] text-[var(--cb-text)] outline-none placeholder:text-[var(--cb-faint)] focus:border-[var(--cb-text)]"
            />
          </label>
        </div>

        {shown.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-[13px] font-semibold">
              {loading ? text("Loading subscriptions…", "Chargement des abonnements…") : subscriptions.length === 0 ? text("No subscriptions yet", "Aucun abonnement") : text("No matching subscriptions", "Aucun abonnement correspondant")}
            </p>
            <p className="cb-faint mt-1 text-[11.5px]">
              {loading ? text("Your saved subscriptions will appear here.", "Vos abonnements enregistrés apparaîtront ici.") : subscriptions.length === 0 ? text("Add your first plan to start tracking costs and renewals.", "Ajoutez votre premier abonnement pour suivre les coûts et les renouvellements.") : text("Try another search or status filter.", "Essayez une autre recherche ou un autre filtre de statut.")}
            </p>
            {!loading && subscriptions.length === 0 && (
              <button type="button" onClick={onAdd} className="cb-btn cb-btn-ink mt-4 !h-9 !px-4">
                <Plus size={14} aria-hidden="true" /> {text("Add subscription", "Ajouter un abonnement")}
              </button>
            )}
          </div>
        ) : (
          <ul className="m-0 list-none divide-y divide-[var(--cb-line)] p-0">
            {shown.map((sub) => {
              const monthly = sub.frequency === "one_time" ? null : sub.amount * PER_MONTH[sub.frequency];
              const statusLabel = sub.status === "trial" ? text("Trial", "Essai") : text(({ active: "Active", paused: "Paused", cancelled: "Cancelled" } as const)[sub.status as "active" | "paused" | "cancelled"] ?? sub.status, ({ active: "Actif", paused: "En pause", cancelled: "Résilié" } as const)[sub.status as "active" | "paused" | "cancelled"] ?? sub.status);
              return (
                <li key={sub.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-4 sm:grid-cols-[minmax(0,1.45fr)_minmax(115px,.7fr)_minmax(150px,.9fr)_auto] sm:gap-4 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <SubscriptionLogo name={sub.name} className="h-10 w-10 shrink-0 rounded-[12px]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[13px] font-semibold">{sub.name}</p>
                        {sub.status === "trial" && <span className="cb-well rounded-full px-2 py-0.5 text-[10px] font-semibold">{statusLabel}</span>}
                      </div>
                      {sub.note && <p className="cb-faint mt-0.5 truncate text-[11px]">{sub.note}</p>}
                    </div>
                  </div>

                  <div className="max-sm:text-right">
                    <div>
                      <p className="text-[12.5px] font-semibold">{money(sub.amount, sub.currency, language)}</p>
                      <p className="cb-faint mt-0.5 text-[11px]">{PER_PERIOD[sub.frequency]}{monthly !== null && sub.frequency !== "monthly" && `, ${text("about", "soit")} ${money(monthly, sub.currency, language)} ${text("a month", "par mois")}`}</p>
                    </div>
                  </div>

                  <div>
                    {isBilled(sub) ? (
                      <RenewalInput sub={sub} onSetRenewal={onSetRenewal} language={language} />
                    ) : (
                      <span className="cb-muted text-[11px]">{statusLabel}</span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(sub)}
                      aria-label={text("Edit ", "Modifier ") + sub.name}
                      title={text("Edit subscription", "Modifier l’abonnement")}
                      className="cb-muted grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
                    >
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(sub)}
                      aria-label={text("Delete ", "Supprimer ") + sub.name}
                      title={text("Delete subscription", "Supprimer l’abonnement")}
                      className="cb-muted grid h-9 w-9 place-items-center rounded-full hover:bg-red-500/10 hover:text-red-500"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AlternativesSection subscriptions={subscriptions} language={language} />
    </div>
  );
}

/* ── Calendar ───────────────────────────────────────────────────────────── */
const BRAND: Record<string, string> = {
  Netflix: "#E50914", Spotify: "#1DB954", Deezer: "#7C3AED", "YouTube Premium": "#FF0033",
  "Disney+": "#113CCF", "Amazon Prime": "#00A8E0", "iCloud+": "#5C9AE8", "Google One": "#4285F4",
  Dropbox: "#0061FF", "ChatGPT Plus": "#10A37F", "Claude Pro": "#D97757",
  "Gemini Advanced": "#4285F4", "Adobe Creative Cloud": "#EB1000", "Canva Pro": "#7D2AE8",
  "Xbox Game Pass": "#107C10", "PlayStation Plus": "#003791", Notion: "#777777",
};
const FALLBACK = ["#D9A900", "#8B5CF6", "#EC4899", "#14B8A6", "#64748B", "#FF6D00"];
function subscriptionColor(sub: TrackedSubscription) {
  const hash = [...sub.name].reduce((v, c) => v + c.charCodeAt(0), 0);
  return BRAND[sub.name] ?? FALLBACK[hash % FALLBACK.length]!;
}

const GAP = 3;
const PAST = "rgba(128,128,128,.22)";

const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);
function addMonths(d: Date, n: number) {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
}
function duration(from: Date, to: Date, language: "en" | "fr" = "en") {
  let months = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth();
  if (addMonths(from, months) > to) months--;
  const days = daysBetween(addMonths(from, months), to);
  const y = Math.floor(months / 12), m = months % 12;
  if (language === "fr") {
    if (y) return m ? `${y} an${y > 1 ? "s" : ""} ${m} mois` : `${y} an${y > 1 ? "s" : ""}`;
    if (m) return days ? `${m} mois ${days} j` : `${m} mois`;
    return days === 1 ? "1 jour" : `${days} jours`;
  }
  if (y) return m ? `${y} yr ${m} mo` : `${y} yr`;
  if (m) return days ? `${m} mo ${days} d` : `${m} mo`;
  return days === 1 ? "1 day" : `${days} days`;
}
/** Which year of the subscription (0, 1, 2…) a date falls in. */
function yearIndex(start: Date, date: Date) {
  let i = 0;
  while (addMonths(start, 12 * (i + 1)) <= date) i++;
  return i;
}

/** Today's date, refreshed so a cell turns grey even if the page stays open overnight. */
function useTodayISO() {
  const [today, setToday] = useState(() => iso(startOfToday()));
  useEffect(() => {
    const id = setInterval(() => setToday(iso(startOfToday())), 60_000);
    return () => clearInterval(id);
  }, []);
  return today;
}

const inDays = (n: number, language: "en" | "fr" = "en") => language === "fr" ? (n === 0 ? "aujourd’hui" : n === 1 ? "demain" : `dans ${n} jours`) : (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);

function SubscriptionGrid({ sub, todayISO, onEdit, onboardingTarget, language }: {
  sub: TrackedSubscription; todayISO: string; onEdit: (sub: TrackedSubscription) => void; onboardingTarget?: string; language?: "en" | "fr";
}) {
  const text = (english: string, french: string) => language === "fr" ? french : english;
  const [picked, setPicked] = useState<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const today = parseISO(todayISO);
  const start = parseISO((sub.lastPaymentDate || sub.nextRenewal)!);
  const halted = !isBilled(sub);
  const stop = halted ? start : null;

  const ref = today < start ? start : stop && today > stop ? stop : today;
  const current = yearIndex(start, ref);
  const lastPage = stop ? yearIndex(start, stop) : current + 1;
  const page = Math.min(picked ?? current, lastPage);

  const from = addMonths(start, 12 * page);
  const nextYear = addMonths(start, 12 * (page + 1));
  let to = new Date(nextYear.getFullYear(), nextYear.getMonth(), nextYear.getDate() - 1);
  if (stop && stop < to) to = stop;

  const days = Array.from({ length: daysBetween(from, to) + 1 }, (_, i) =>
    new Date(from.getFullYear(), from.getMonth(), from.getDate() + i));
  const offset = (from.getDay() + 6) % 7;
  const slots: (Date | null)[] = [...Array<null>(offset).fill(null), ...days];
  const columns = Math.ceil(slots.length / 7);

  const charges = new Set(chargesBetween(sub, from, to).map(iso).filter((d) => isBilled(sub) || isPaid(sub, d)));
  const color = subscriptionColor(sub);

  // Keep all 12 months in one horizontal line. Every four week-columns
  // receive a slightly larger gap, while the cells remain the same size.
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const usable = width || 600;
  const separatorGap = 9;
  const separatorCount = Math.floor(Math.max(0, columns - 1) / 4);
  const cell = Math.max(5, Math.min(19, Math.floor((usable - (columns - 1) * GAP - separatorCount * separatorGap) / Math.max(1, columns))));
  const gridWidth = columns * cell + Math.max(0, columns - 1) * GAP + separatorCount * separatorGap;
  const weekOffset = (week: number) => week * (cell + GAP) + Math.floor(week / 4) * separatorGap;

  // Center each month label over the exact week-columns occupied by that month.
  // The timeline remains continuous, with its existing divider every four weeks.
  const labels: { center: number; text: string }[] = [];
  for (let month = new Date(from.getFullYear(), from.getMonth(), 1); month <= to; month = new Date(month.getFullYear(), month.getMonth() + 1, 1)) {
    const monthStart = month < from ? from : month;
    const calendarMonthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const monthEnd = calendarMonthEnd > to ? to : calendarMonthEnd;
    const firstDayIndex = daysBetween(from, monthStart);
    const lastDayIndex = daysBetween(from, monthEnd);
    const startWeek = Math.floor((offset + firstDayIndex) / 7);
    const endWeek = Math.floor((offset + lastDayIndex) / 7);

    // Every week is one horizontal column; weekdays are stacked vertically.
    // Center this month inside its own first-to-last week-column span. Each
    // label is positioned independently, so one month cannot shift another.
    const monthLeft = weekOffset(startWeek);
    const monthRight = weekOffset(endWeek) + cell;
    labels.push({
      center: (monthLeft + monthRight) / 2,
      text: month.toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", { month: "short" }),
    });
  }


  let headline = start <= today ? duration(start, today, language) : text(`In ${daysBetween(today, start)} d`, `Dans ${daysBetween(today, start)} j`);
  let caption = sub.lastPaymentDate ? text("since last payment", "depuis le dernier paiement") : text("until next payment", "avant le prochain paiement");
  if (halted) {
    headline = text("Stopped", "Arrêté");
    caption = text(({ paused: "Paused", cancelled: "Cancelled" } as const)[sub.status as "paused" | "cancelled"] ?? sub.status, ({ paused: "En pause", cancelled: "Résilié" } as const)[sub.status as "paused" | "cancelled"] ?? sub.status);
  }

  const passedShare = Math.round((days.filter((d) => d < today).length / days.length) * 100);
  const upcoming = isBilled(sub) ? nextCharge(sub) : null;
  const next = upcoming;
  const picking = selected && selected >= iso(from) && selected <= iso(to) ? selected : null;

  const arrow = "grid size-7 shrink-0 place-items-center rounded-full transition hover:bg-[var(--subscription-well)] disabled:opacity-30";
  const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);
  const facts = [
    { label: text("Last payment", "Dernier paiement"), value: sub.lastPaymentDate ? shortDate(parseISO(sub.lastPaymentDate), language) : text("Not recorded", "Non renseigné"), detail: "" },
    { label: text("Next charge", "Prochain paiement"), value: next ? capital(inDays(daysBetween(today, next), language)) : text("None", "Aucun"), detail: next ? shortDate(next, language) : "" },
  ];
  const share = halted ? 100 : start > today ? 0 : passedShare;

  return (
    <article data-onboarding-target={onboardingTarget} className="subscription-pane min-w-0 p-4 sm:p-6">
      <header className="flex items-center gap-3">
        <SubscriptionLogo name={sub.name} className="!size-11 shrink-0 !rounded-[13px]" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[16px] font-semibold tracking-[-0.015em]">{sub.name}</h2>
          <p className="subscription-muted truncate text-[12.5px]">{money(sub.amount, sub.currency, language)}, {text(CYCLE_LABEL[sub.frequency], ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel", one_time: "Unique" } as const)[sub.frequency]).toLowerCase()}</p>
        </div>
        <div className="text-right">
          <p className="text-[24px] font-semibold leading-none tracking-[-0.035em] max-sm:text-[18px]">{headline}</p>
          <p className="subscription-faint mt-1 text-[12px]">{caption}</p>
        </div>
        <button type="button" onClick={() => onEdit(sub)} aria-label={text(`Edit ${sub.name}`, `Modifier ${sub.name}`)} className={`${arrow} subscription-muted self-start`}>
          <Pencil size={13} aria-hidden="true" />
        </button>
      </header>

      <div className="mt-4 h-[3px] rounded-full" style={{ background: `linear-gradient(90deg, ${color} ${100 - share}%, ${PAST} ${100 - share}%)` }} />

      <dl className="m-0 mt-3 grid grid-cols-2 gap-3">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="subscription-faint text-[11px] font-semibold">{f.label}</dt>
            <dd className="m-0 mt-0.5 text-[13.5px] font-semibold">{f.value}</dd>
            {f.detail && <dd className="subscription-faint m-0 text-[11.5px]">{f.detail}</dd>}
          </div>
        ))}
      </dl>

      <div className="mt-4 flex min-w-0 gap-2 rounded-[16px] p-3 sm:p-4" style={{ background: `${color}0F` }}>
        <div className="subscription-faint flex shrink-0 flex-col pt-5 text-[10px]" aria-hidden="true">
          {(language === "fr" ? ["L", "M", "M", "J", "V", "S", "D"] : ["M", "T", "W", "T", "F", "S", "S"]).map((day, index) => (
            <span key={index} className="w-3 text-center" style={{ height: cell, lineHeight: `${cell}px`, marginBottom: index === 6 ? 0 : GAP }}>{day}</span>
          ))}
        </div>
        <div
          ref={gridRef}
          role="img"
          aria-label={text(`${sub.name}: ${days.filter((d) => !halted && d >= today).length} days remaining in this view`, `${sub.name} : ${days.filter((d) => !halted && d >= today).length} jours restants dans cette vue`)}
          className="min-w-0 flex-1 overflow-x-auto"
        >
          <div style={{ width: Math.max(gridWidth, 1) }}>
            <div className="subscription-muted relative h-5 text-[11px] font-medium" aria-hidden="true">
              {labels.map((label, index) => (
                <span
                  key={index}
                  className="absolute -translate-x-1/2 whitespace-nowrap text-center"
                  style={{ left: label.center }}
                >
                  {label.text}
                </span>
              ))}
            </div>
            <div className="flex items-start">
              {Array.from({ length: columns }, (_, week) => (
                <div
                  key={week}
                  className="flex shrink-0 flex-col"
                  style={{
                    width: cell,
                    gap: GAP,
                    marginRight: week === columns - 1 ? 0 : GAP + (week % 4 === 3 ? separatorGap : 0),
                  }}
                >
                  {slots.slice(week * 7, (week + 1) * 7).map((date, dayIndex) => {
                    if (!date) return <span key={`pad-${week}-${dayIndex}`} style={{ width: cell, height: cell }} />;
                    const key = iso(date);
                    const nextChargeISO = next ? iso(next) : null;
                    const nextMonthlyPeriodIsUnpaid = sub.frequency === "monthly" && nextChargeISO !== null && key >= nextChargeISO;
                    const passed = halted || date < today || nextMonthlyPeriodIsUnpaid;
                    return (
                      <span
                        key={key}
                        title={`${shortDate(date, language)}${charges.has(key) ? `, ${text("charge", "paiement")} ${money(sub.amount, sub.currency, language)}` : ""}`}
                        onClick={() => setSelected(selected === key ? null : key)}
                        className="cursor-pointer transition-transform hover:scale-125"
                        style={{
                          width: cell,
                          height: cell,
                          borderRadius: Math.round(cell / 3.5),
                          background: passed ? PAST : color,
                          boxShadow: key === todayISO ? "0 0 0 2px var(--subscription-text, #171717)" : undefined,
                          outline: key === picking ? `2px solid ${color}` : undefined,
                          outlineOffset: 2,
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-3 flex min-h-7 flex-wrap items-center justify-between gap-2 text-[12px]">
        <p className="subscription-muted" aria-live="polite">
          {picking ? (
            <>
              <b>{shortDate(parseISO(picking), language)}</b>: {text("day", "jour")} {daysBetween(start, parseISO(picking)) + 1},{" "}
              {halted || picking < todayISO ? text("passed", "écoulé") : picking === todayISO ? text("today", "aujourd’hui") : text("remaining", "restant")}
              {charges.has(picking) && `, ${text("charge of", "paiement de")} ${money(sub.amount, sub.currency, language)}`}
            </>
          ) : halted ? text("Stopped", "Arrêté") : start > today ? text("Not started yet", "Pas encore commencé") : `${passedShare}% ${text("of this year passed", "de l’année écoulée")}`}
        </p>
        {lastPage > 0 && (
          <span className="subscription-faint flex items-center gap-1">
            <button type="button" className={arrow} disabled={page === 0} aria-label={text("Previous year", "Année précédente")} onClick={() => setPicked(page - 1)}><ChevronLeft size={14} /></button>
            {shortDate(from, language)} {text("to", "au")} {shortDate(to, language)}
            <button type="button" className={arrow} disabled={page === lastPage} aria-label={text("Next year", "Année suivante")} onClick={() => setPicked(page + 1)}><ChevronRight size={14} /></button>
          </span>
        )}
      </footer>
    </article>
  );
}

const VIEWS = [["all", "All"], ["active", "Active"], ["stopped", "Stopped"]] as const;

export function CalendarView({ language, subscriptions, loading, onEdit }: ViewProps & {
  onEdit: (sub: TrackedSubscription) => void;
}) {
  const text = (english: string, french: string) => language === "fr" ? french : english;
  const todayISO = useTodayISO();
  const today = parseISO(todayISO);
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("all");
  const isStopped = (s: TrackedSubscription) => !isBilled(s);
  const active = subscriptions.filter((s) => !isStopped(s));

  const charges = active
    .flatMap((s) => {
      const date = nextCharge(s);
      return date ? [{ sub: s, date }] : [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const soonest = new Map(charges.map((c) => [c.sub.id, c.date.getTime()]));
  const first = charges[0];

  // Soonest charge first, then the others by name.
  const shown = subscriptions
    .filter((s) => (s.lastPaymentDate || s.nextRenewal) && (view === "all" || (view === "stopped") === isStopped(s)))
    .sort((a, b) => (soonest.get(a.id) ?? Infinity) - (soonest.get(b.id) ?? Infinity) || a.name.localeCompare(b.name));
  const undated = subscriptions.filter((s) => !s.lastPaymentDate && !s.nextRenewal);
  const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

  return (
    <div className="mx-auto flex w-full max-w-[900px] min-w-0 flex-col gap-4">
      <h1 data-onboarding-target="calendar-title" className="text-[28px] font-semibold leading-none tracking-[-0.025em]">{text("Calendar", "Calendrier")}</h1>

      <dl data-onboarding-target="calendar-summary" className="subscription-pane m-0 grid divide-[var(--subscription-line)] max-sm:divide-y sm:grid-cols-3 sm:divide-x">
        {[
          { label: text("Per month", "Par mois"), value: totals(active.map((s) => ({ amount: s.amount * PER_MONTH[s.frequency], currency: s.currency })), language), meta: `${active.length} ${text("active", "actifs")}` },
          { label: text("Next charge", "Prochain paiement"), value: first ? capital(inDays(daysBetween(today, first.date), language)) : "—", meta: first ? `${first.sub.name}, ${money(first.sub.amount, first.sub.currency, language)}` : text("No payment date yet", "Aucune date de paiement") },
          { label: text("Active subscriptions", "Abonnements actifs"), value: String(active.length), meta: text("Currently active", "Actuellement actifs") },
        ].map((f) => (
          <div key={f.label} className="min-w-0 px-5 py-4">
            <dt className="subscription-muted text-[12px] font-semibold">{f.label}</dt>
            <dd className="m-0 mt-1 truncate text-[24px] font-semibold tracking-[-0.03em]">{f.value}</dd>
            <dd className="subscription-faint m-0 truncate text-[12.5px]">{f.meta}</dd>
          </div>
        ))}
      </dl>

      {subscriptions.length === 0 ? (
        <p data-onboarding-target="calendar-content" className="subscription-muted py-12 text-center text-[13px]">
          {loading ? text("Loading…", "Chargement…") : text("No subscriptions yet. Add one from Subscriptions to see its days.", "Aucun abonnement. Ajoutez-en un depuis Abonnements pour afficher sa durée.")}
        </p>
      ) : (
        <>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <div className="subscription-well inline-flex rounded-full p-[3px]" role="group" aria-label={text("Filter by status", "Filtrer par statut")}>
              {VIEWS.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
                  className={`h-8 rounded-full px-4 text-[12.5px] font-semibold transition ${view === id ? "bg-[var(--subscription-glass-3)] shadow-sm" : "subscription-muted"}`}>
                  {text(label, ({ All: "Tous", Active: "Actifs", Stopped: "Arrêtés" } as const)[label])}
                </button>
              ))}
            </div>
          </div>

          {shown.map((s, index) => (
            <SubscriptionGrid
              key={s.id}
              sub={s}
              todayISO={todayISO}
              onEdit={onEdit}
              onboardingTarget={index === 0 ? "calendar-content" : undefined}
              language={language}
            />
          ))}
          {shown.length === 0 && <p data-onboarding-target={undated.length ? undefined : "calendar-content"} className="subscription-muted py-8 text-center text-[13px]">{text("Nothing to show here.", "Rien à afficher.")}</p>}
        </>
      )}

      {undated.length > 0 && (
        <div data-onboarding-target={shown.length === 0 ? "calendar-content" : undefined} className="flex flex-wrap items-center gap-2">
          <span className="subscription-muted text-[12.5px]">{text("Add a payment date to see:", "Ajoutez une date de paiement pour afficher :")}</span>
          {undated.map((s) => (
            <button key={s.id} type="button" onClick={() => onEdit(s)} className="subscription-well inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold">
              {s.name}<Pencil size={11} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
