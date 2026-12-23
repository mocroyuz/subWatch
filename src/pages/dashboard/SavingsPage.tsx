import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { SubscriptionLogo } from "../../components/dashboard/subscriptionLogos";
import { Empty, Headline, Row, Rows, Section, ToolPage, inkButton, showDate, useText } from "../../components/tools/kit";
import { bestSavings, PRICES_CHECKED_ON } from "../../lib/alternatives";
import { formatMoney } from "../../lib/pro";
import { listAlternativeSuggestions, type AlternativeSuggestion } from "../../services/financeService";
import { listTrackedSubscriptions } from "../../services/subscriptionService";
import type { TrackedSubscription } from "../../types";

export function SavingsPage() {
  const { language, text } = useText();
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [suggestions, setSuggestions] = useState<AlternativeSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([listTrackedSubscriptions(), listAlternativeSuggestions()])
      .then(([subs, alternatives]) => { if (active) { setSubscriptions(subs); setSuggestions(alternatives); } })
      .catch(() => { if (active) setError(text("Your savings could not be calculated. Reload the page.", "Vos économies n’ont pas pu être calculées. Rechargez la page.")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const offers = useMemo(() => bestSavings(subscriptions, suggestions, language), [subscriptions, suggestions, language]);
  const total = (months: number) => {
    const sums = new Map<string, number>();
    for (const item of offers) sums.set(item.currency, (sums.get(item.currency) ?? 0) + item.saving * months);
    return [...sums].map(([currency, value]) => formatMoney(value, currency, language)).join(" + ");
  };

  return (
    <ToolPage title={text("Savings", "Économies")} description={text("What you would keep by moving each subscription to its cheapest alternative.", "Ce que vous garderiez en passant chaque abonnement à son alternative la moins chère.")} loading={loading} error={error}>
      {offers.length > 0 && <Headline label={text("Possible savings per year", "Économies possibles par an")} value={total(12)} others={[{ label: text("Per month", "Par mois"), value: total(1) }]} />}
      {offers.length === 0 && !error && (
        <div className="mt-9">{subscriptions.length
          ? <Empty title={text("You already pay a good price", "Vous payez déjà un bon prix")}>{text("We know no cheaper offer for your current subscriptions.", "Nous ne connaissons pas d’offre moins chère pour vos abonnements actuels.")}</Empty>
          : <Empty title={text("No subscription yet", "Aucun abonnement pour le moment")} action={<Link to="/app/subscriptions" className={inkButton}>{text("Go to my subscriptions", "Aller à mes abonnements")}</Link>}>{text("Add one to see what you could save.", "Ajoutez-en un pour voir ce que vous pourriez économiser.")}</Empty>}</div>
      )}
      {offers.length > 0 && (
        <Section title={text("Where to save", "Où économiser")}>
          <Rows>{offers.map((item) => (
            <Row key={item.id} leading={<SubscriptionLogo name={item.subscription} className="!h-12 !w-12 !rounded-[14px]" />} title={item.subscription}
              meta={<>
                {text("Switch to", "Passer à")}{" "}
                {item.url ? <a href={item.url} target="_blank" rel="noreferrer" className="font-semibold text-[var(--cb-text)] underline decoration-[var(--cb-line-2)] underline-offset-4 hover:decoration-current">{item.provider}<ArrowUpRight size={14} aria-hidden="true" className="ml-0.5 inline align-[-2px]" /></a> : <span className="font-semibold text-[var(--cb-text)]">{item.provider}</span>}
                <span className="block">{item.addedByUser ? text("Price you entered", "Prix que vous avez saisi") : item.note}</span>
              </>}
              value={`− ${formatMoney(item.saving * 12, item.currency, language)}`} valueMeta={text("per year", "par an")} />
          ))}</Rows>
          <p className="cb-muted mt-4 max-w-[68ch] text-[14px] leading-6">{text(`Public prices in France on ${showDate(PRICES_CHECKED_ON, language)}, and prices you entered. Check the provider’s site before switching.`, `Prix publics en France au ${showDate(PRICES_CHECKED_ON, language)}, et prix que vous avez saisis. Vérifiez sur le site du fournisseur avant de changer.`)}</p>
        </Section>
      )}
    </ToolPage>
  );
}
