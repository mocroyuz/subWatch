/*
 * Structure adapted from two MIT components found on 21st.dev:
 * Project Timeline (PrequelUI Animate) and Upcoming Renewals (arhamkhnz/studio-blocks).
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, X } from "lucide-react";
import { SubscriptionLogo } from "../dashboard/subscriptionLogos";
import { DatePopover } from "./DatePopover";
import { Segmented } from "./PaymentParts";
import { addDays, addMonths, chargesBetween, daysBetween, duration, inDays, isBilled, iso, lifespan, parseISO, startOfToday, type Lifespan } from "../../lib/schedule";
import type { TrackedSubscription } from "../../types";

type Lang = "en" | "fr";
type Text = (english: string, french: string) => string;
type Row = { sub: TrackedSubscription; life: Lifespan };
type SetPeriod = (id: string, dates: { startDate?: string | null; endDate?: string | null }) => void;

const BRAND: Record<string, string> = {
  Netflix: "#E50914", Spotify: "#1DB954", Deezer: "#7C3AED", "YouTube Premium": "#FF0033",
  "Disney+": "#113CCF", "Amazon Prime": "#00A8E0", "iCloud+": "#5C9AE8", "Google One": "#4285F4",
  Dropbox: "#0061FF", "ChatGPT Plus": "#10A37F", "Claude Pro": "#D97757",
  "Gemini Advanced": "#4285F4", "Adobe Creative Cloud": "#EB1000", "Canva Pro": "#7D2AE8",
  "Xbox Game Pass": "#107C10", "PlayStation Plus": "#003791", Notion: "#777777",
};
const FALLBACK = ["#D9A900", "#8B5CF6", "#EC4899", "#14B8A6", "#64748B", "#FF6D00"];
const colorOf = (name: string) => BRAND[name] ?? FALLBACK[[...name].reduce((v, c) => v + c.charCodeAt(0), 0) % FALLBACK.length]!;

const localeOf = (language: Lang) => (language === "fr" ? "fr-FR" : "en-GB");
const money = (n: number, currency: string, language: Lang) => new Intl.NumberFormat(localeOf(language), { style: "currency", currency }).format(n);
const fullDate = (d: Date, language: Lang) => d.toLocaleDateString(localeOf(language), { day: "numeric", month: "long", year: "numeric" });

/** Today's date, refreshed so the page stays right when it is left open overnight. */
function useToday() {
  const [today, setToday] = useState(() => iso(startOfToday()));
  useEffect(() => {
    const id = setInterval(() => setToday(iso(startOfToday())), 60_000);
    return () => clearInterval(id);
  }, []);
  return parseISO(today);
}

/** The one thing to know about a subscription today. */
function statusOf({ sub, life }: Row, today: Date, language: Lang, text: Text) {
  const { start, end, endKnown, next } = life;
  if (end && end < today) return text(`Ended ${duration(end, today, language)} ago`, `Terminé depuis ${duration(end, today, language)}`);
  if (start && start > today) return text(`Starts ${inDays(daysBetween(today, start), language)}`, `Commence ${inDays(daysBetween(today, start), language)}`);
  if (end) {
    const when = inDays(daysBetween(today, end), language);
    return endKnown ? text(`Ends ${when}`, `Se termine ${when}`) : text(`Paid until ${fullDate(end, language)}`, `Payé jusqu’au ${fullDate(end, language)}`);
  }
  if (next) return sub.frequency === "one_time" ? text(`Charged ${inDays(daysBetween(today, next), language)}`, `Prélevé ${inDays(daysBetween(today, next), language)}`) : text(`Renews ${inDays(daysBetween(today, next), language)}`, `Se renouvelle ${inDays(daysBetween(today, next), language)}`);
  return start ? text("No upcoming payment", "Aucun paiement à venir") : text("Date missing", "Date manquante");
}

/* ── Timeline: one bar per subscription, from its start to its end ─────── */
function Track({ row, from, to, today }: { row: Row; from: Date; to: Date; today: Date }) {
  const { sub, life } = row;
  const total = daysBetween(from, to);
  const at = (d: Date) => (daysBetween(from, d) / total) * 100;
  const color = colorOf(sub.name);
  const months: Date[] = [];
  for (let m = addMonths(from, 1); m < to; m = addMonths(m, 1)) months.push(m);

  const left = life.start ? Math.max(0, at(life.start)) : 0;
  const right = life.end ? Math.min(100, at(life.end)) : 100;
  const visible = life.start !== null && left < 100 && right > 0 && right >= left;
  const elapsed = Math.min(right, Math.max(left, at(today)));
  const closed = life.end !== null && life.end <= to;
  const cuts = visible ? chargesBetween(sub, from, to, today).filter((d) => at(d) > left && at(d) < right && (!life.next || iso(d) !== iso(life.next))) : [];

  return (
    <div className="relative h-full min-h-9" aria-hidden="true">
      {months.map((m) => <span key={iso(m)} className="absolute inset-y-0 w-px bg-[var(--cb-line)]" style={{ left: `${at(m)}%` }} />)}
      {visible && (
        <span
          className="absolute top-1/2 h-4 -translate-y-1/2 overflow-hidden"
          style={{
            left: `${left}%`,
            width: `max(6px, ${right - left}%)`,
            borderRadius: `${life.start! >= from ? 6 : 0}px ${closed ? 6 : 0}px ${closed ? 6 : 0}px ${life.start! >= from ? 6 : 0}px`,
            background: `${color}40`,
            maskImage: closed ? undefined : "linear-gradient(to right, #000 calc(100% - 40px), transparent)",
          }}
        >
          <span className="absolute inset-y-0 left-0" style={{ width: right > left ? `${((elapsed - left) / (right - left)) * 100}%` : "100%", background: color }} />
          {cuts.map((d) => <span key={iso(d)} className="absolute inset-y-0 w-[2px] bg-[var(--cb-surface)]" style={{ left: `${((at(d) - left) / (right - left)) * 100}%` }} />)}
        </span>
      )}
      {life.next && at(life.next) >= 0 && at(life.next) <= 100 && (
        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-[var(--cb-surface)]" style={{ left: `${at(life.next)}%`, borderColor: color }} />
      )}
      {at(today) >= 0 && at(today) <= 100 && <span className="absolute inset-y-0 w-[2px] -translate-x-1/2 bg-[var(--cb-text)]" style={{ left: `${at(today)}%` }} />}
    </div>
  );
}

const RANGES = [3, 6, 12] as const;
type Range = `${(typeof RANGES)[number]}`;
const ROW = "grid grid-cols-1 sm:grid-cols-[236px_minmax(0,1fr)]";

function Timeline({ rows, today, selectedId, onSelect, language, text }: {
  rows: Row[]; today: Date; selectedId: string | null; onSelect: (id: string) => void; language: Lang; text: Text;
}) {
  const [range, setRange] = useState<Range>("6");
  const [shift, setShift] = useState(0);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const count = Number(range);
  // Today sits about a third of the way in: some history, more of what is coming.
  const from = new Date(today.getFullYear(), today.getMonth() - Math.floor(count / 3) + shift, 1);
  const to = addMonths(from, count);
  const total = daysBetween(from, to);
  const months = Array.from({ length: count }, (_, i) => addMonths(from, i));
  const todayAt = (daysBetween(from, today) / total) * 100;
  const step = Math.max(1, count / 3);
  const arrow = "grid size-9 max-lg:size-11 place-items-center rounded-full hover:bg-[var(--cb-well)]";

  const move = (event: KeyboardEvent, index: number) => {
    const target = event.key === "ArrowDown" ? index + 1 : event.key === "ArrowUp" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? rows.length - 1 : null;
    const row = target === null ? undefined : rows[target];
    if (!row) return;
    event.preventDefault();
    onSelect(row.sub.id);
    buttons.current.get(row.sub.id)?.focus();
  };

  return (
    <section data-onboarding-target="calendar-summary" className="cb-pane min-w-0 overflow-hidden" aria-label={text("Start and end of each subscription", "Début et fin de chaque abonnement")}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <Segmented
          label={text("Period shown", "Période affichée")}
          value={range}
          onChange={(value) => { setRange(value); setShift(0); }}
          options={[
            { id: "3", label: text("3 months", "3 mois") },
            { id: "6", label: text("6 months", "6 mois") },
            { id: "12", label: text("1 year", "1 an") },
          ]}
        />
        <div className="flex items-center max-sm:w-full max-sm:justify-between">
          <button type="button" className={arrow} onClick={() => setShift(shift - step)} aria-label={text("Earlier", "Plus tôt")}><ChevronLeft size={16} /></button>
          <button type="button" onClick={() => setShift(0)} disabled={shift === 0} className="h-9 max-lg:h-11 rounded-full px-3 text-[12px] max-lg:text-[13px] font-semibold hover:bg-[var(--cb-well)] disabled:opacity-40">{text("Today", "Aujourd’hui")}</button>
          <button type="button" className={arrow} onClick={() => setShift(shift + step)} aria-label={text("Later", "Plus tard")}><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className={`${ROW} border-b border-[var(--cb-line)] px-4 sm:px-5`} aria-hidden="true">
        <span className="max-sm:hidden" />
        <div className="cb-faint relative h-7 text-[11px]">
          {months.map((m, i) => (
            <span key={iso(m)} className={`absolute whitespace-nowrap ${count === 12 && i % 2 ? "max-sm:hidden" : ""} ${i ? "pl-1.5" : ""}`} style={{ left: `${(daysBetween(from, m) / total) * 100}%` }}>
              {m.toLocaleDateString(localeOf(language), { month: "short", ...(i === 0 || m.getMonth() === 0 ? { year: "2-digit" } : {}) })}
            </span>
          ))}
          {todayAt >= 0 && todayAt <= 100 && <span className="absolute bottom-0 size-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-[var(--cb-text)]" style={{ left: `${todayAt}%` }} />}
        </div>
      </div>

      <ul className="m-0 list-none divide-y divide-[var(--cb-line)] p-0">
        {rows.map((row, index) => {
          const selected = row.sub.id === selectedId;
          return (
            <li key={row.sub.id}>
              <button
                ref={(node) => { if (node) buttons.current.set(row.sub.id, node); else buttons.current.delete(row.sub.id); }}
                type="button"
                aria-pressed={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onSelect(row.sub.id)}
                onKeyDown={(event) => move(event, index)}
                className={`${ROW} w-full px-4 text-left -outline-offset-2 sm:px-5 ${selected ? "bg-[var(--cb-well)]" : "hover:bg-[var(--cb-surface-2)]"}`}
              >
                <span className="flex min-w-0 items-center gap-3 pr-3 max-sm:pt-3 sm:py-3">
                  <SubscriptionLogo name={row.sub.name} className="!size-9 shrink-0 !rounded-[11px]" />
                  <span className="min-w-0 max-sm:flex max-sm:flex-1 max-sm:items-baseline max-sm:justify-between max-sm:gap-3 max-[23.4rem]:block">
                    <span className="block truncate text-[13px] font-semibold">{row.sub.name}</span>
                    <span className="cb-muted block truncate text-[11.5px] max-sm:shrink-0">{statusOf(row, today, language, text)}</span>
                  </span>
                </span>
                <Track row={row} from={from} to={to} today={today} />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="cb-faint border-t border-[var(--cb-line)] px-4 py-3 text-[11px] leading-5 sm:px-5">
        {text("Solid colour: time gone by. Light colour: time to come. Each cut is a payment, the circle is the next one.", "Couleur pleine : temps écoulé. Couleur claire : temps à venir. Chaque coupure est un paiement, le rond est le prochain.")}
      </p>
    </section>
  );
}

/* ── The selected subscription: its dates, readable and editable ───────── */
function Details({ row, today, onSetRenewal, onSetPeriod, onEdit, language, text }: {
  row: Row; today: Date; onSetRenewal: (id: string, date: string | null) => void; onSetPeriod?: SetPeriod; onEdit: (sub: TrackedSubscription) => void; language: Lang; text: Text;
}) {
  const { sub, life } = row;
  const color = colorOf(sub.name);
  const { period } = life;
  const length = period ? Math.max(1, daysBetween(period.from, period.to)) : 1;
  const left = period ? Math.max(0, daysBetween(today, period.to)) : 0;
  const cycle = ({ weekly: text("a week", "par semaine"), monthly: text("a month", "par mois"), quarterly: text("a quarter", "par trimestre"), yearly: text("a year", "par an"), one_time: text("one-time", "paiement unique") } as const)[sub.frequency];
  const field = "flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5";

  return (
    <section className="cb-pane min-w-0 p-4 sm:p-5" aria-label={text(`Dates of ${sub.name}`, `Dates de ${sub.name}`)}>
      <header className="flex items-center gap-3">
        <SubscriptionLogo name={sub.name} className="!size-11 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[16px] font-semibold tracking-[-0.015em]">{sub.name}</h2>
          <p className="cb-muted text-[12px]">{money(sub.amount, sub.currency, language)} {cycle}</p>
        </div>
        <button type="button" onClick={() => onEdit(sub)} aria-label={text(`Edit ${sub.name}`, `Modifier ${sub.name}`)} className="cb-muted grid size-9 max-lg:size-11 place-items-center rounded-full hover:bg-[var(--cb-well)]"><Pencil size={14} aria-hidden="true" /></button>
      </header>

      <p className="mt-4 text-[22px] font-semibold leading-tight tracking-[-0.03em]">{statusOf(row, today, language, text)}</p>
      {life.startKnown && life.start! <= today && !(life.end && life.end < today) && (
        <p className="cb-muted mt-1 text-[12.5px]">{text(`Subscribed for ${duration(life.start!, today, language)}`, `Abonné depuis ${duration(life.start!, today, language)}`)}</p>
      )}

      {period && period.to >= today && period.from <= today && (
        <div className="mt-4">
          <div className="h-2 overflow-hidden rounded-full" style={{ background: `${color}40` }}>
            <div className="h-full" style={{ width: `${((length - left) / length) * 100}%`, background: color }} />
          </div>
          <p className="cb-faint mt-1.5 flex justify-between gap-3 text-[11px]">
            <span>{fullDate(period.from, language)}</span><span className="text-right">{fullDate(period.to, language)}</span>
          </p>
        </div>
      )}

      <dl className="m-0 mt-4 divide-y divide-[var(--cb-line)] border-t border-[var(--cb-line)]">
        <div className={field}>
          <dt className="text-[12.5px] font-semibold">{text("Started", "Début")}</dt>
          <dd className="m-0">
            {onSetPeriod ? (
              <DatePopover value={sub.startDate ?? ""} placeholder={text("Add the start", "Ajouter le début")} maxDate={sub.endDate ?? undefined} language={language}
                label={text(`Start date of ${sub.name}`, `Date de début de ${sub.name}`)} onChange={(startDate) => onSetPeriod(sub.id, { startDate })} />
            ) : <span className="text-[12.5px]">{life.start ? fullDate(life.start, language) : "—"}</span>}
          </dd>
        </div>
        {isBilled(sub, today) && !(sub.endDate && !life.next) && (
          <div className={field}>
            <dt className="text-[12.5px] font-semibold">{text("Next payment", "Prochain paiement")}</dt>
            <dd className="m-0"><DatePopover value={life.next ? iso(life.next) : ""} language={language} label={text(`Next payment of ${sub.name}`, `Prochain paiement de ${sub.name}`)} onChange={(date) => onSetRenewal(sub.id, date)} /></dd>
          </div>
        )}
        <div className={field}>
          <dt className="text-[12.5px] font-semibold">{text("Ends", "Fin")}</dt>
          <dd className="m-0 flex items-center gap-1">
            {onSetPeriod && sub.endDate && (
              <button type="button" onClick={() => onSetPeriod(sub.id, { endDate: null })} aria-label={text(`Remove the end date of ${sub.name}`, `Retirer la date de fin de ${sub.name}`)} className="cb-muted grid size-9 max-lg:size-11 place-items-center rounded-full hover:bg-[var(--cb-well)]"><X size={14} aria-hidden="true" /></button>
            )}
            {onSetPeriod ? (
              <DatePopover value={sub.endDate ?? ""} placeholder={life.end ? `≈ ${life.end.toLocaleDateString(localeOf(language), { day: "numeric", month: "short", year: "numeric" })}` : text("No end date", "Sans date de fin")} minDate={sub.startDate ?? undefined} language={language}
                label={text(`End date of ${sub.name}`, `Date de fin de ${sub.name}`)} onChange={(endDate) => onSetPeriod(sub.id, { endDate })} />
            ) : <span className="text-[12.5px]">{life.end ? fullDate(life.end, language) : text("No end date", "Sans date de fin")}</span>}
          </dd>
        </div>
      </dl>
      {!life.startKnown && life.start && (
        <p className="cb-faint mt-2 text-[11px] leading-5">{text("The bar starts at the first payment we know of. Add the real start to see the whole history.", "La barre commence au premier paiement connu. Ajoutez le vrai début pour voir tout l’historique.")}</p>
      )}
    </section>
  );
}

/* ── The next seven days: payments and endings ─────────────────────────── */
function NextWeek({ rows, today, onSelect, language, text }: { rows: Row[]; today: Date; onSelect: (id: string) => void; language: Lang; text: Text }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const events = rows.flatMap(({ sub, life }) => [
    ...(life.end && life.end >= today ? [{ sub, date: iso(life.end), ends: true }] : []),
    ...(isBilled(sub, today) ? chargesBetween(sub, today, days[6]!, today).map((d) => ({ sub, date: iso(d), ends: false })) : []),
  ]).filter((event) => event.date <= iso(days[6]!));
  const [picked, setPicked] = useState<string | null>(null);
  const day = days.find((d) => iso(d) === picked) ?? days.find((d) => events.some((e) => e.date === iso(d))) ?? days[0]!;
  const shown = events.filter((event) => event.date === iso(day));

  return (
    <section data-onboarding-target="calendar-content" className="cb-pane min-w-0 p-4 sm:p-5" aria-labelledby="next-week-title">
      <h2 id="next-week-title" className="text-[15px] font-semibold tracking-[-0.02em]">{text("Next 7 days", "Les 7 prochains jours")}</h2>
      <div role="group" aria-label={text("Choose a day", "Choisir un jour")} className="mt-3 grid grid-cols-7 gap-1">
        {days.map((d) => {
          const count = events.filter((e) => e.date === iso(d)).length;
          const on = iso(d) === iso(day);
          return (
            <button key={iso(d)} type="button" aria-pressed={on} onClick={() => setPicked(iso(d))}
              aria-label={`${d.toLocaleDateString(localeOf(language), { weekday: "long", day: "numeric", month: "long" })}, ${count} ${text(count === 1 ? "event" : "events", count > 1 ? "échéances" : "échéance")}`}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-xl py-2 ${on ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "hover:bg-[var(--cb-well)]"}`}>
              <span className={`text-[11px] ${on ? "opacity-70" : "cb-muted"}`}>{d.toLocaleDateString(localeOf(language), { weekday: "short" }).replace(".", "")}</span>
              <span className="text-[15px] font-semibold tabular-nums">{d.getDate()}</span>
              <span className={`size-1.5 rounded-full bg-current ${count ? "" : "invisible"}`} />
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="mt-4 border-t border-[var(--cb-line)] pt-3">
        <p className="cb-muted text-[12px] first-letter:uppercase">{day.toLocaleDateString(localeOf(language), { weekday: "long", day: "numeric", month: "long" })}</p>
        {shown.length === 0 ? <p className="mt-2 text-[13px]">{text("Nothing that day.", "Rien ce jour-là.")}</p> : (
          <ul className="m-0 mt-1 list-none p-0">
            {shown.map(({ sub, ends }) => (
              <li key={`${sub.id}-${ends}`}>
                <button type="button" onClick={() => onSelect(sub.id)} className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-[var(--cb-well)]">
                  <SubscriptionLogo name={sub.name} className="!size-9 shrink-0 !rounded-[11px]" />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{sub.name}</span>
                  <span className="text-[13px] font-semibold tabular-nums">{ends ? text("Ends", "Se termine") : money(sub.amount, sub.currency, language)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function CalendarView({ language = "en", subscriptions, loading, onAdd, onSetRenewal, onSetPeriod, onEdit }: {
  language?: Lang;
  subscriptions: TrackedSubscription[];
  loading: boolean;
  onAdd: () => void;
  onSetRenewal: (id: string, date: string | null) => void;
  onSetPeriod?: SetPeriod;
  onEdit: (sub: TrackedSubscription) => void;
}) {
  const text: Text = (english, french) => (language === "fr" ? french : english);
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null);

  // What happens soonest comes first, what is already over comes last.
  const urgency = ({ life }: Row) => {
    const dates = [life.next, life.end].filter((d): d is Date => d !== null && d >= today).map((d) => d.getTime());
    return dates.length ? Math.min(...dates) : life.end ? Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER - 1;
  };
  const rows = subscriptions
    .map((sub) => ({ sub, life: lifespan(sub, today) }))
    .sort((a, b) => urgency(a) - urgency(b) || a.sub.name.localeCompare(b.sub.name));
  const selected = rows.find((row) => row.sub.id === picked) ?? rows[0];

  return (
    <div className="flex min-w-0 flex-col gap-5 pb-2">
      <h1 data-onboarding-target="calendar-title" className="text-[30px] font-semibold leading-tight tracking-[-0.045em] max-sm:text-[25px]">{text("Calendar", "Calendrier")}</h1>
      {!selected ? (
        <section data-onboarding-target="calendar-summary" className="cb-pane p-6 sm:p-8">
          <p data-onboarding-target="calendar-content" className="text-[14px] font-semibold">
            {loading ? text("Loading your subscriptions…", "Chargement de vos abonnements…") : text("Add a subscription to see when it starts, renews and ends.", "Ajoutez un abonnement pour voir quand il commence, se renouvelle et se termine.")}
          </p>
          {!loading && <button type="button" onClick={onAdd} className="cb-btn cb-btn-ink mt-4"><Plus size={16} aria-hidden="true" />{text("Add subscription", "Ajouter un abonnement")}</button>}
        </section>
      ) : (
        <>
          <Timeline rows={rows} today={today} selectedId={selected.sub.id} onSelect={setPicked} language={language} text={text} />
          <div className="grid min-w-0 items-start gap-5 lg:grid-cols-2">
            <Details key={selected.sub.id} row={selected} today={today} onSetRenewal={onSetRenewal} onSetPeriod={onSetPeriod} onEdit={onEdit} language={language} text={text} />
            <NextWeek rows={rows} today={today} onSelect={setPicked} language={language} text={text} />
          </div>
        </>
      )}
    </div>
  );
}
