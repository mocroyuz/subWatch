import { Pencil, Plus, Search, Trash2, BadgeCheck, ExternalLink } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SubscriptionLogo } from "./dashboard/subscriptionLogos";
import { AutomaticAlternatives } from "./subscriptions/AutomaticAlternatives";
import { DatePopover } from "./subscriptions/DatePopover";
import { DailyBars, PaidProgress, Segmented, UpcomingPayments } from "./subscriptions/PaymentParts";
import { chargesBetween, daysBetween, isBilled, isPaid, iso, nextCharge, startOfToday } from "../lib/schedule";
import { useAccess } from "../context/AccessContext";
import type { TrackedSubscription } from "../types";
import { listAlternativeSuggestions, type AlternativeSuggestion, type BillCycle } from "../services/financeService";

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
const money = (n: number, currency: string, language: "en" | "fr" = "en") => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency }).format(n);
/** Sums per currency: different currencies are never added together. */
function totals(items: { amount: number; currency: string }[], language: "en" | "fr" = "en") {
  const sums = new Map<string, number>();
  for (const item of items) sums.set(item.currency, (sums.get(item.currency) ?? 0) + item.amount);
  return sums.size ? [...sums].map(([currency, amount]) => money(amount, currency, language)).join(" + ") : money(0, "EUR", language);
}

function RenewalInput({ sub, onSetRenewal, language = "en" }: { sub: TrackedSubscription; onSetRenewal: ViewProps["onSetRenewal"]; language?: "en" | "fr" }) {
  const next = nextCharge(sub);
  return (
    <DatePopover
      value={next ? iso(next) : sub.nextRenewal ?? ""}
      onChange={(date) => onSetRenewal(sub.id, date)}
      label={language === "fr" ? `Choisir la prochaine date de renouvellement pour ${sub.name}` : `Choose next renewal date for ${sub.name}`}
      language={language}
    />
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

function AlternativesSection({ subscriptions, subscriptionsLoading, language }: { subscriptions: TrackedSubscription[]; subscriptionsLoading: boolean; language?: "en" | "fr" }) {
  const lang = language ?? "en";
  const text = (english: string, french: string) => lang === "fr" ? french : english;
  const cycleName = (cycle: BillCycle) => text(
    ({ weekly: "Weekly", monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly" } as const)[cycle],
    ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel" } as const)[cycle],
  );
  const [suggestions, setSuggestions] = useState<AlternativeSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    listAlternativeSuggestions()
      .then((rows) => { if (alive) setSuggestions(rows); })
      .catch((cause) => { if (alive) setError(cause instanceof Error ? cause.message : text("Unable to load alternatives.", "Impossible de charger les alternatives.")); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const grouped = useMemo(() => suggestions.reduce<Record<string, AlternativeSuggestion[]>>((acc, item) => {
    (acc[item.subscription_id] ??= []).push(item);
    return acc;
  }, {}), [suggestions]);

  const baseMonthly = (sub: TrackedSubscription) => sub.amount * PER_MONTH[sub.frequency];
  const alternativeMonthly = (item: AlternativeSuggestion) => (item.estimated_amount ?? 0) * ({ weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 } as const)[item.billing_cycle];

  return (
    <section className="cb-pane min-w-0 overflow-hidden p-4 sm:p-5" aria-labelledby="alternatives-section-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="alternatives-section-title" className="text-[15px] font-semibold tracking-[-0.02em]">{text("Cheaper alternatives", "Alternatives moins chères")}</h2>
        </div>
      </header>

      {error && <p role="alert" className="mt-3 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-[11.5px] text-red-500">{error}</p>}
      {!subscriptionsLoading && <AutomaticAlternatives subscriptions={subscriptions} language={lang} />}

      {!loading && suggestions.length > 0 && <h3 className="mt-6 text-[13px] font-semibold">{text("Offers you added", "Offres que vous avez ajoutées")}</h3>}
      {!loading && suggestions.length > 0 && (
        <div className="mt-4 grid min-w-0 gap-3 lg:grid-cols-2">
          {subscriptions.filter((sub) => grouped[sub.id]?.length).map((sub) => (
            <article key={sub.id} className="min-w-0 rounded-xl border border-[var(--cb-line)] bg-[var(--cb-glass-2)]">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--cb-line)] px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <SubscriptionLogo name={sub.name} className="size-8 shrink-0 rounded-[9px]" />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold">{sub.name}</p>
                    <p className="cb-faint mt-0.5 truncate text-[10px] max-lg:text-[11.5px]">{text("Current price", "Prix actuel")} : {money(sub.amount, sub.currency, lang)} · {text(CYCLE_LABEL[sub.frequency], ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel", one_time: "Unique" } as const)[sub.frequency])}</p>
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
                          <p className="cb-faint mt-1 text-[10px] max-lg:text-[11.5px]">{item.compatibility_score ?? "—"}% {text("compatibility", "de compatibilité")} · {cycleName(item.billing_cycle)}</p>
                          {item.notes && <p className="cb-muted mt-1.5 text-[10.5px] max-lg:text-[11.5px]">{item.notes}</p>}
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[12px] font-semibold tabular-nums">{item.estimated_amount === null ? text("Price unavailable", "Prix indisponible") : money(item.estimated_amount, item.currency, lang)}</p>
                          {saving === null ? <p className="cb-faint mt-1 text-[9.5px] max-lg:text-[11.5px]">{text("Different currency", "Devise différente")}</p> : <p className="cb-muted mt-1 text-[9.5px] max-lg:text-[11.5px]">{saving > 0 ? text("Save ", "Économisez ") + money(saving, sub.currency, lang) + text("/month", "/mois") : text("No monthly saving at this price", "Aucune économie mensuelle à ce prix")}</p>}
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="cb-faint inline-flex items-center gap-1 text-[9.5px] max-lg:text-[11.5px]">{item.source_checked_at ? <><BadgeCheck className="size-3" aria-hidden="true" /> {text("Checked by you on", "Vérifié par vous le")} {new Date(item.source_checked_at).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB")}</> : text("Source not checked by you", "Source non vérifiée par vous")}</span>
                        <a href={item.source_url ?? item.website_url ?? "#"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] max-lg:text-[11.5px] font-semibold text-[var(--cb-text)] hover:underline">{text("Open source", "Ouvrir la source")} <ExternalLink className="size-3" aria-hidden="true" /></a>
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
  const { can } = useAccess();
  const [period, setPeriod] = useState<"thisMonth" | "lastMonth" | "7days">("thisMonth");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const today = startOfToday();
  const billed = subscriptions.filter((sub) => isBilled(sub));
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

  const missingDates = recurring.filter((sub) => !sub.endDate && !nextCharge(sub));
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
          <label className="relative block w-full sm:w-[280px] lg:w-[250px]">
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
              const statusLabel = sub.endDate && !isBilled(sub) ? text("Ended", "Terminé") : sub.status === "trial" ? text("Trial", "Essai") : text(({ active: "Active", paused: "Paused", cancelled: "Cancelled" } as const)[sub.status as "active" | "paused" | "cancelled"] ?? sub.status, ({ active: "Actif", paused: "En pause", cancelled: "Résilié" } as const)[sub.status as "active" | "paused" | "cancelled"] ?? sub.status);
              return (
                <li key={sub.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-4 sm:grid-cols-[minmax(0,1.45fr)_minmax(115px,.7fr)_minmax(150px,.9fr)_auto] sm:gap-4 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <SubscriptionLogo name={sub.name} className="h-10 w-10 shrink-0 rounded-[12px]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="min-w-0 text-[13px] font-semibold max-sm:text-[14px] sm:truncate">{sub.name}</p>
                        {sub.status === "trial" && <span className="cb-well rounded-full px-2 py-0.5 text-[10px] max-lg:text-[11.5px] font-semibold">{statusLabel}</span>}
                      </div>
                      {sub.note && <p className="cb-faint mt-0.5 truncate text-[11px]">{sub.note}</p>}
                    </div>
                  </div>

                  <div className="max-sm:max-w-[132px] max-sm:text-right">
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
                      className="cb-muted grid h-9 w-9 max-lg:size-11 place-items-center rounded-full hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
                    >
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(sub)}
                      aria-label={text("Delete ", "Supprimer ") + sub.name}
                      title={text("Delete subscription", "Supprimer l’abonnement")}
                      className="cb-muted grid h-9 w-9 max-lg:size-11 place-items-center rounded-full hover:bg-red-500/10 hover:text-red-500"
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

      {can("cheaper_alternatives") && <AlternativesSection subscriptions={subscriptions} subscriptionsLoading={loading} language={language} />}
    </div>
  );
}
