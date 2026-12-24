import { useState } from "react";
import { SubscriptionLogo } from "../dashboard/subscriptionLogos";

type Lang = "en" | "fr";
const locale = (l?: Lang) => (l === "fr" ? "fr-FR" : "en-GB");
const money = (n: number, currency: string, l?: Lang) =>
  new Intl.NumberFormat(locale(l), { style: "currency", currency }).format(n);

/* ── Sélecteur à pastille glissante ───────────────────────────────────── */
export function Segmented<T extends string>({ options, value, onChange, label, tone = "cb" }: {
  options: readonly { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  tone?: "cb" | "subscription";
}) {
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  const track = tone === "cb" ? "bg-[var(--cb-well)]" : "subscription-well";
  const thumb = tone === "cb" ? "bg-[var(--cb-pill)]" : "bg-[var(--subscription-glass-3)]";
  const on = tone === "cb" ? "text-[var(--cb-on-pill)]" : "";
  const off = tone === "cb" ? "cb-muted" : "subscription-muted";

  return (
    <div role="group" aria-label={label} className={`${track} relative grid max-w-full auto-cols-fr grid-flow-col rounded-full p-1`}>
      <span
        aria-hidden="true"
        className={`${thumb} absolute bottom-1 left-1 top-1 rounded-full shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none`}
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={`relative z-10 inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[11.5px] max-lg:h-10 max-lg:text-[12.5px] max-[23.4rem]:px-2 max-[23.4rem]:text-[12px] font-semibold focus-visible:outline focus-visible:outline-2 ${o.id === value ? on : off}`}
        >
          {o.label}
          {o.count !== undefined && <span className="tabular-nums opacity-60 max-[23.4rem]:hidden">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ── Réglé / restant sur la période ───────────────────────────────────── */
export function PaidProgress({ payments, language }: {
  payments: { amount: number; currency: string; paid: boolean }[];
  language?: Lang;
}) {
  const fr = language === "fr";
  return (
    <div className="mt-5 space-y-3">
      {[...new Set(payments.map((p) => p.currency))].map((currency) => {
        const list = payments.filter((p) => p.currency === currency);
        const total = list.reduce((s, p) => s + p.amount, 0);
        const paid = list.reduce((s, p) => s + (p.paid ? p.amount : 0), 0);
        return (
          <div key={currency}>
            <div className="mb-1.5 flex justify-between gap-3 text-[11.5px]">
              <span><b className="tabular-nums">{money(paid, currency, language)}</b> <span className="cb-muted">{fr ? "réglés" : "paid"}</span></span>
              <span><b className="tabular-nums">{money(total - paid, currency, language)}</b> <span className="cb-muted">{fr ? "à venir" : "to go"}</span></span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--cb-well)]">
              <div className="h-full rounded-full bg-[var(--cb-primary)] transition-[width] duration-500" style={{ width: `${total ? (paid / total) * 100 : 0}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Les 3 prochains paiements ────────────────────────────────────────── */
export function UpcomingPayments({ items, language }: {
  items: { id: string; name: string; amount: number; currency: string; date: Date }[];
  language?: Lang;
}) {
  const fr = language === "fr";
  const next = [...items].sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 3);
  if (!next.length) return null;
  return (
    <div className="mt-5">
      <h3 className="mb-2 text-[13px] font-semibold">{fr ? "Prochains paiements" : "Coming up"}</h3>
      <ul className="m-0 grid list-none gap-2 p-0 md:grid-cols-3">
        {next.map((item, i) => (
          <li key={item.id} className={`flex min-w-0 items-center gap-3 rounded-2xl border p-3 ${i === 0 ? "border-[var(--cb-primary)] bg-[var(--cb-glass-2)]" : "border-[var(--cb-line)]"}`}>
            <SubscriptionLogo name={item.name} className="size-9 shrink-0 rounded-[11px]" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold">{item.name}</p>
              <p className="cb-muted text-[11px]">{item.date.toLocaleDateString(locale(language), { weekday: "short", day: "numeric", month: "short" })}</p>
            </div>
            <p className="text-[12.5px] font-semibold tabular-nums">{money(item.amount, item.currency, language)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Graphique par jour, lisible au survol, au clic et au clavier ─────── */
export function DailyBars({ days, amounts, currency, language }: {
  days: Date[];
  amounts: number[];
  currency: string;
  language?: Lang;
}) {
  const [active, setActive] = useState<number | null>(null);
  const fr = language === "fr";
  const max = Math.max(0, ...amounts);
  const today = new Date().toDateString();
  const fmt = (d?: Date) => d?.toLocaleDateString(locale(language), { day: "numeric", month: "short" }) ?? "";
  const average = amounts.reduce((s, n) => s + n, 0) / Math.max(1, days.length);

  return (
    <div className="mt-5 border-t border-[var(--cb-line)] pt-4">
      <div className="mb-3 flex justify-between gap-3 text-[11.5px]">
        <p className="font-semibold">{fr ? "Par jour" : "Per day"}</p>
        <p className="cb-muted tabular-nums" aria-live="polite">
          {active === null
            ? `${fr ? "Moyenne" : "Average"} ${money(average, currency, language)}`
            : `${fmt(days[active])} : ${money(amounts[active] ?? 0, currency, language)}`}
        </p>
      </div>
      <div className="flex h-24 items-stretch gap-[3px]" onMouseLeave={() => setActive(null)}>
        {amounts.map((amount, i) => (
          <button
            key={i}
            type="button"
            tabIndex={amount > 0 ? 0 : -1}
            aria-label={`${fmt(days[i])} : ${money(amount, currency, language)}`}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            className="flex min-w-[3px] flex-1 items-end"
          >
            <span
              className="w-full rounded-t-[3px] transition-opacity"
              style={{
                height: amount > 0 ? `${Math.max(12, (amount / max) * 100)}%` : 4,
                background: amount > 0 ? "var(--cb-primary)" : days[i]?.toDateString() === today ? "var(--cb-faint)" : "var(--cb-well)",
                opacity: active === null || active === i ? 1 : 0.4,
              }}
            />
          </button>
        ))}
      </div>
      <div className="cb-faint mt-1 flex justify-between text-[11px]">
        <span>{fmt(days[0])}</span>
        <span>{fmt(days[days.length - 1])}</span>
      </div>
    </div>
  );
}
