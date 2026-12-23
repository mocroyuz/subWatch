import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, CalendarDays, CalendarClock, Clock3, Pencil, Plus, Search, Trash2, TrendingUp, Wallet, ArrowUpRight } from "lucide-react";
import { SubscriptionLogo } from "./dashboard/subscriptionLogos";
import { Calendar } from "./ui/Calendar";
import type { TrackedSubscription } from "../types";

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

function formatCurrencyMap(values: Map<string, number>, language: "en" | "fr" = "en") {
  return values.size
    ? [...values.entries()].map(([currency, amount]) => money(amount, currency, language)).join(" · ")
    : "—";
}

export function SubscriptionsView({ language, subscriptions, loading, onAdd, onSetRenewal, onEdit, onDelete }: ViewProps & {
  onEdit: (sub: TrackedSubscription) => void;
  onDelete: (sub: TrackedSubscription) => void;
}) {
  const text = (english: string, french: string) => language === "fr" ? french : english;
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const today = startOfToday();
  const next30Days = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30);
  const billed = subscriptions.filter(isBilled);
  const recurring = billed.filter((sub) => sub.frequency !== "one_time");
  const monthlyByCurrency = sumByCurrency(
    recurring.map((sub) => ({
      amount: sub.amount * PER_MONTH[sub.frequency],
      currency: sub.currency,
    })),
  );
  const annualByCurrency = new Map(
    [...monthlyByCurrency.entries()].map(([currency, amount]) => [currency, amount * 12]),
  );

  const nextPayments = billed
    .flatMap((sub) => {
      const date = nextCharge(sub);
      return date ? [{ sub, date }] : [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const dueSoon = billed
    .flatMap((sub) =>
      chargesBetween(sub, today, next30Days)
        .filter((date) => !isPaid(sub, iso(date)))
        .map((date) => ({ sub, date })),
    )
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const dueSoonByCurrency = sumByCurrency(
    dueSoon.map(({ sub }) => ({ amount: sub.amount, currency: sub.currency })),
  );

  const missingDates = recurring.filter((sub) => !nextCharge(sub));
  const activeCount = subscriptions.filter((sub) => sub.status === "active").length;
  const trialCount = subscriptions.filter((sub) => sub.status === "trial").length;
  const nextPayment = nextPayments[0] ?? null;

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

  const spendGroups = [...monthlyByCurrency.keys()].map((currency) => {
    const entries = recurring
      .filter((sub) => sub.currency === currency)
      .map((sub) => ({
        sub,
        monthly: sub.amount * PER_MONTH[sub.frequency],
      }))
      .sort((a, b) => b.monthly - a.monthly);
    return { currency, entries: entries.slice(0, 5), max: Math.max(1, ...entries.map((entry) => entry.monthly)) };
  });

  const stats = [
    {
      label: text("Monthly recurring", "Dépenses mensuelles récurrentes"),
      value: formatCurrencyMap(monthlyByCurrency, language),
      note: text("Estimated equivalent · one-time payments excluded", "Équivalent estimé · hors paiements uniques"),
      icon: Wallet,
    },
    {
      label: text("Annual projection", "Projection annuelle"),
      value: formatCurrencyMap(annualByCurrency, language),
      note: text("Based on your current recurring prices", "Calculée à partir de vos tarifs récurrents actuels"),
      icon: TrendingUp,
    },
    {
      label: text("Due in the next 30 days", "À payer dans les 30 prochains jours"),
      value: formatCurrencyMap(dueSoonByCurrency, language),
      note: language === "fr" ? `${dueSoon.length} paiement${dueSoon.length > 1 ? "s" : ""} prévu${dueSoon.length > 1 ? "s" : ""}` : `${dueSoon.length} scheduled payment${dueSoon.length === 1 ? "" : "s"}`,
      icon: CalendarClock,
    },
    {
      label: text("Next payment", "Prochain paiement"),
      value: nextPayment ? shortDate(nextPayment.date, language) : "—",
      note: nextPayment
        ? nextPayment.sub.name + " · " + money(nextPayment.sub.amount, nextPayment.sub.currency, language)
        : text("No upcoming payment date", "Aucune date de paiement à venir"),
      icon: Clock3,
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-5 pb-2">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.045em] max-sm:text-[25px]">{text("Subscriptions", "Abonnements")}</h1>
          <p className="cb-muted mt-1 text-[13px]">{text("See what you pay, what is coming next, and where your money goes.", "Suivez vos dépenses, vos prochains paiements et la répartition de votre budget.")}</p>
        </div>
        <button type="button" onClick={onAdd} className="cb-btn cb-btn-ink !h-10 !px-4">
          <Plus size={16} aria-hidden="true" />
          {text("Add subscription", "Ajouter un abonnement")}
        </button>
      </header>

      <section data-onboarding-target="subscriptions-summary" className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4" aria-label={text("Subscription summary", "Résumé des abonnements")}>
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article key={stat.label} className="cb-pane min-w-0 p-4 sm:p-[18px]">
              <div className="flex items-center justify-between gap-3">
                <p className="cb-muted text-[12px] font-semibold">{stat.label}</p>
                <span className="cb-well grid h-8 w-8 shrink-0 place-items-center rounded-xl">
                  <Icon size={15} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 break-words text-[clamp(20px,2vw,25px)] font-semibold leading-tight tracking-[-0.04em]">{stat.value}</p>
              <p className="cb-faint mt-2 text-[11px] leading-5">{stat.note}</p>
            </article>
          );
        })}
      </section>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.12fr)_minmax(320px,.88fr)]">
        <section data-onboarding-target="subscriptions-cost-breakdown" className="cb-pane min-w-0 p-4 sm:p-5" aria-labelledby="subscription-spend-title">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 id="subscription-spend-title" className="text-[15px] font-semibold tracking-[-0.02em]">{text("Monthly cost by service", "Coût mensuel par service")}</h2>
              <p className="cb-faint mt-1 text-[11.5px]">{text("The most expensive recurring plans, converted to a monthly equivalent.", "Les abonnements récurrents les plus coûteux, ramenés à un coût mensuel.")}</p>
            </div>
            <span className="cb-well rounded-full px-2.5 py-1 text-[10.5px] font-semibold">{recurring.length} {text("recurring", "récurrents")}</span>
          </div>

          {spendGroups.length === 0 ? (
            <div className="cb-well mt-5 rounded-2xl px-4 py-7 text-center">
              <p className="text-[12.5px] font-semibold">{text("No recurring costs yet", "Aucun coût récurrent pour le moment")}</p>
              <p className="cb-faint mt-1 text-[11.5px]">{text("Add a monthly, quarterly, yearly or weekly subscription to see the breakdown.", "Ajoutez un abonnement mensuel, trimestriel, annuel ou hebdomadaire pour voir le détail.")}</p>
            </div>
          ) : (
            <div className="mt-5 grid gap-5">
              {spendGroups.map((group) => (
                <div key={group.currency} className="min-w-0">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="cb-muted text-[11px] font-bold uppercase tracking-[0.12em]">{group.currency}</p>
                    <p className="text-[12px] font-semibold">{money(monthlyByCurrency.get(group.currency) ?? 0, group.currency, language)} {text("/ mo", "/ mois")}</p>
                  </div>
                  <div className="grid gap-3">
                    {group.entries.map(({ sub, monthly }) => (
                      <div key={sub.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <SubscriptionLogo name={sub.name} className="h-7 w-7 shrink-0 rounded-[9px]" />
                          <span className="truncate text-[12px] font-semibold">{sub.name}</span>
                        </div>
                        <span className="text-[11.5px] font-semibold">{money(monthly, group.currency, language)}</span>
                        <div className="col-span-2 h-[5px] overflow-hidden rounded-full bg-[var(--cb-well)]">
                          <div className="h-full rounded-full bg-[var(--cb-primary)]" style={{ width: ((monthly / group.max) * 100) + "%" }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  {recurring.filter((sub) => sub.currency === group.currency).length > group.entries.length && (
                    <p className="cb-faint mt-2 text-[10.5px]">{text(`Showing the top ${group.entries.length} of ${recurring.filter((sub) => sub.currency === group.currency).length} plans in this currency.`, `Affichage des ${group.entries.length} offres les plus coûteuses sur ${recurring.filter((sub) => sub.currency === group.currency).length} dans cette devise.`)}</p>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="cb-faint mt-4 border-t border-[var(--cb-line)] pt-3 text-[10.5px] leading-5">
            {text("Weekly prices are multiplied by 52 and divided by 12. Quarterly and yearly prices are spread over their billing period. Different currencies are never added together.", "Les prix hebdomadaires sont multipliés par 52 puis divisés par 12. Les prix trimestriels et annuels sont répartis sur leur période de facturation. Les devises différentes ne sont jamais additionnées entre elles.")}
          </p>
        </section>

        <section data-onboarding-target="subscriptions-upcoming" className="cb-pane min-w-0 p-4 sm:p-5" aria-labelledby="upcoming-payments-title">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 id="upcoming-payments-title" className="text-[15px] font-semibold tracking-[-0.02em]">{text("Upcoming payments", "Paiements à venir")}</h2>
              <p className="cb-faint mt-1 text-[11.5px]">{text("The next 30 days, based on your saved payment dates.", "Les 30 prochains jours, selon les dates de paiement enregistrées.")}</p>
            </div>
            <span className="cb-well grid h-8 w-8 shrink-0 place-items-center rounded-xl"><CalendarDays size={15} aria-hidden="true" /></span>
          </div>

          {dueSoon.length === 0 ? (
            <div className="cb-well mt-5 rounded-2xl px-4 py-7 text-center">
              <p className="text-[12.5px] font-semibold">{text("Nothing scheduled in the next 30 days", "Aucun paiement prévu dans les 30 prochains jours")}</p>
              <p className="cb-faint mt-1 text-[11.5px]">{text("New payment dates will appear here when they are available.", "Les prochaines dates de paiement apparaîtront ici.")}</p>
            </div>
          ) : (
            <ul className="mt-3 m-0 list-none divide-y divide-[var(--cb-line)] p-0">
              {dueSoon.slice(0, 6).map(({ sub, date }, index) => {
                const remaining = daysBetween(today, date);
                const when = remaining === 0 ? text("Today", "Aujourd’hui") : remaining === 1 ? text("Tomorrow", "Demain") : text(`In ${remaining} days`, `Dans ${remaining} jours`);
                return (
                  <li key={sub.id + "-" + iso(date) + "-" + index} className="flex min-w-0 items-center gap-3 py-3">
                    <div className="cb-well grid h-10 w-10 shrink-0 content-center justify-items-center rounded-xl">
                      <span className="text-[14px] font-bold leading-none">{date.getDate()}</span>
                      <span className="cb-faint mt-1 text-[9px] font-semibold uppercase">{date.toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", { month: "short" })}</span>
                    </div>
                    <SubscriptionLogo name={sub.name} className="h-8 w-8 shrink-0 rounded-[10px]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold">{sub.name}</p>
                      <p className="cb-faint mt-0.5 text-[10.5px]">{when} · {text(CYCLE_LABEL[sub.frequency], ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel", one_time: "Unique" } as const)[sub.frequency])}</p>
                    </div>
                    <p className="shrink-0 text-[12px] font-semibold">{money(sub.amount, sub.currency, language)}</p>
                  </li>
                );
              })}
            </ul>
          )}
          {dueSoon.length > 6 && (
            <p className="cb-faint mt-2 text-[10.5px]">{text(`And ${dueSoon.length - 6} more scheduled payment${dueSoon.length - 6 === 1 ? "" : "s"}.`, `Et ${dueSoon.length - 6} autre${dueSoon.length - 6 === 1 ? "" : "s"} paiement${dueSoon.length - 6 === 1 ? "" : "s"} prévu${dueSoon.length - 6 === 1 ? "" : "s"}.`)}</p>
          )}
        </section>
      </div>

      {missingDates.length > 0 && (
        <aside className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--cb-line-2)] bg-[var(--cb-well)] px-4 py-3.5" aria-label={text("Subscriptions missing payment dates", "Abonnements sans date de paiement")}>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold">{text(`${missingDates.length} subscription${missingDates.length === 1 ? "" : "s"} need a payment date`, `${missingDates.length} abonnement${missingDates.length === 1 ? "" : "s"} nécessite${missingDates.length === 1 ? "" : "nt"} une date de paiement`)}</p>
            <p className="cb-muted mt-0.5 text-[11px]">{text(`Add the next renewal date to include ${missingDates.length === 1 ? "it" : "them"} in your upcoming payment forecast.`, "Ajoutez la prochaine date de renouvellement pour inclure ces abonnements dans les prévisions de paiement.")}</p>
          </div>
          <button type="button" onClick={() => { setFilter("active"); setQuery(""); }} className="cb-btn !h-9 !px-3 text-[11.5px]">
            {text("Review subscriptions", "Vérifier les abonnements")}
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        </aside>
      )}

      <section className="cb-pane min-w-0 overflow-hidden" aria-labelledby="subscription-list-title">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--cb-line)] px-4 py-4 sm:px-5">
          <div>
            <h2 id="subscription-list-title" className="text-[15px] font-semibold tracking-[-0.02em]">{text("All subscriptions", "Tous les abonnements")}</h2>
            <p className="cb-faint mt-1 text-[11px]">{language === "fr" ? `${subscriptions.length} abonnement${subscriptions.length === 1 ? "" : "s"} enregistré${subscriptions.length === 1 ? "" : "s"} · ${activeCount} actif${activeCount === 1 ? "" : "s"}${trialCount ? ` · ${trialCount} essai${trialCount === 1 ? "" : "s"}` : ""}` : `${subscriptions.length} saved plan${subscriptions.length === 1 ? "" : "s"} · ${activeCount} active${trialCount ? " · " + trialCount + " trial" + (trialCount === 1 ? "" : "s") : ""}`}</p>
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
          <div className="flex w-full items-center gap-1 overflow-x-auto sm:w-auto" role="group" aria-label={text("Filter by subscription status", "Filtrer par statut d’abonnement")}>
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={"inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold transition-colors " + (filter === item.id ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "cb-muted hover:bg-[var(--cb-well)]")}
              >
                {text(item.label, ({ All: "Tous", Active: "Actifs", Paused: "En pause", Cancelled: "Résiliés" } as const)[item.label as "All" | "Active" | "Paused" | "Cancelled"])}
                <span className={filter === item.id ? "opacity-70" : "cb-faint"}>{filterCount(item.id)}</span>
              </button>
            ))}
          </div>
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
                <li key={sub.id} className="flex min-w-0 flex-col gap-3 px-4 py-4 sm:grid sm:grid-cols-[minmax(0,1.45fr)_minmax(115px,.7fr)_minmax(150px,.9fr)_auto] sm:items-center sm:gap-4 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <SubscriptionLogo name={sub.name} className="h-10 w-10 shrink-0 rounded-[12px]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[12.5px] font-semibold">{sub.name}</p>
                        <span className="cb-well rounded-full px-2 py-0.5 text-[9.5px] font-semibold">{statusLabel}</span>
                      </div>
                      <p className="cb-faint mt-1 truncate text-[10.5px]">{text(CYCLE_LABEL[sub.frequency], ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel", one_time: "Unique" } as const)[sub.frequency])}{sub.note ? " · " + sub.note : ""}</p>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between gap-2 sm:block">
                    <span className="cb-faint text-[10px] sm:hidden">{text("Price", "Prix")}</span>
                    <div>
                      <p className="text-[12.5px] font-semibold">{money(sub.amount, sub.currency, language)}</p>
                      <p className="cb-faint mt-0.5 text-[10px]">{monthly === null ? text("One-time", "Paiement unique") : money(monthly, sub.currency, language) + text(" / mo est.", " / mois estimés")}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:block">
                    <span className="cb-faint text-[10px] sm:hidden">{isBilled(sub) ? text("Next payment", "Prochain paiement") : text("Status", "Statut")}</span>
                    {isBilled(sub) ? (
                      <RenewalInput sub={sub} onSetRenewal={onSetRenewal} language={language} />
                    ) : (
                      <span className="cb-muted text-[11px]">{statusLabel}</span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1 border-t border-[var(--cb-line)] pt-2 sm:border-0 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => onEdit(sub)}
                      aria-label={text("Edit ", "Modifier ") + sub.name}
                      title={text("Edit subscription", "Modifier l’abonnement")}
                      className="cb-well grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--cb-glass-3)]"
                    >
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(sub)}
                      aria-label={text("Delete ", "Supprimer ") + sub.name}
                      title={text("Delete subscription", "Supprimer l’abonnement")}
                      className="grid h-9 w-9 place-items-center rounded-full text-red-500 hover:bg-red-500/10"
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

  // Keep each calendar month in its own block. Each block contains the real
  // Monday-to-Sunday weeks needed for that month (normally 4–6 columns).
  const monthGroups: { key: string; label: string; slots: (Date | null)[]; weeks: number }[] = [];
  for (let cursor = new Date(from.getFullYear(), from.getMonth(), 1); cursor <= to; cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)) {
    const monthStart = cursor < from ? from : cursor;
    const calendarMonthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
    const monthEnd = calendarMonthEnd > to ? to : calendarMonthEnd;
    const monthDays = Array.from({ length: daysBetween(monthStart, monthEnd) + 1 }, (_, i) =>
      new Date(monthStart.getFullYear(), monthStart.getMonth(), monthStart.getDate() + i));
    const offset = (monthStart.getDay() + 6) % 7;
    const rawSlots: (Date | null)[] = [...Array<null>(offset).fill(null), ...monthDays];
    const weeks = Math.ceil(rawSlots.length / 7);
    const slots = [...rawSlots, ...Array<null>(weeks * 7 - rawSlots.length).fill(null)];
    monthGroups.push({
      key: `${cursor.getFullYear()}-${cursor.getMonth()}`,
      label: cursor.toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", { month: "short" }),
      slots,
      weeks,
    });
  }

  const charges = new Set(chargesBetween(sub, from, to).map(iso).filter((d) => isBilled(sub) || isPaid(sub, d)));
  const color = subscriptionColor(sub);

  // Fit complete month blocks into rows while keeping a clear gap between months.
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const usable = width || 600;
  const monthsPerRow = usable >= 680 ? 4 : usable >= 460 ? 3 : usable >= 280 ? 2 : 1;
  const monthRows = Array.from({ length: Math.ceil(monthGroups.length / monthsPerRow) }, (_, i) =>
    monthGroups.slice(i * monthsPerRow, (i + 1) * monthsPerRow));
  const monthGap = 12;
  const maxWeeksPerRow = Math.max(1, ...monthRows.map((row) => row.reduce((sum, month) => sum + month.weeks, 0)));
  const maxMonthsInRow = Math.min(monthsPerRow, monthGroups.length);
  const cell = Math.max(5, Math.min(19, Math.floor((usable - (maxWeeksPerRow - maxMonthsInRow) * GAP - Math.max(0, maxMonthsInRow - 1) * monthGap) / maxWeeksPerRow)));
  const step = cell + GAP;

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

      <div className="mt-4 flex gap-2 rounded-[16px] p-3 sm:p-4" style={{ background: `${color}0F` }}>
        <div className="subscription-faint flex shrink-0 flex-col gap-3 text-[10px]" aria-hidden="true">
          {monthRows.map((row, rowIndex) => (
            <div key={rowIndex} className="grid pt-5" style={{ gridTemplateRows: `repeat(7, ${cell}px)`, rowGap: GAP }}>
              {(language === "fr" ? ["L", "M", "M", "J", "V", "S", "D"] : ["M", "T", "W", "T", "F", "S", "S"]).map((d, i) => <span key={i} className="w-3 text-center" style={{ lineHeight: `${cell}px` }}>{d}</span>)}
            </div>
          ))}
        </div>
        <div
          ref={gridRef}
          role="img"
          aria-label={text(`${sub.name}: ${days.filter((d) => !halted && d >= today).length} days remaining in this view`, `${sub.name} : ${days.filter((d) => !halted && d >= today).length} jours restants dans cette vue`)}
          className="flex min-w-0 flex-1 flex-col gap-3"
        >
          {monthRows.map((row, rowIndex) => (
            <div key={rowIndex} className="flex items-start gap-3">
              {row.map((month) => (
                <div key={month.key} className="shrink-0">
                  <div className="subscription-muted h-5 text-[11px] font-medium" aria-hidden="true">{month.label}</div>
                  <div className="grid grid-flow-col justify-start" style={{ gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoColumns: cell, gap: GAP }}>
                    {month.slots.map((d, i) => {
                      if (!d) return <span key={`pad-${month.key}-${i}`} />;
                      const key = iso(d);
                      const nextChargeISO = next ? iso(next) : null;
                      const nextMonthlyPeriodIsUnpaid = sub.frequency === "monthly" && nextChargeISO !== null && key >= nextChargeISO;
                      const passed = halted || d < today || nextMonthlyPeriodIsUnpaid;
                      return (
                        <span
                          key={key}
                          title={`${shortDate(d, language)}${charges.has(key) ? `, ${text("charge", "paiement")} ${money(sub.amount, sub.currency, language)}` : ""}`}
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
                </div>
              ))}
            </div>
          ))}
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
