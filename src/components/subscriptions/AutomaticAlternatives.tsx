import { useMemo } from "react";
import { ExternalLink } from "lucide-react";
import { SubscriptionLogo } from "../dashboard/subscriptionLogos";
import { PRICES_CHECKED_ON, suggestAlternatives } from "../../lib/alternatives";
import type { TrackedSubscription } from "../../types";

/** Cheaper offers found for the user's subscriptions, without anything to fill in. */
export function AutomaticAlternatives({ subscriptions, language = "en" }: { subscriptions: TrackedSubscription[]; language?: "en" | "fr" }) {
  const text = (english: string, french: string) => (language === "fr" ? french : english);
  const locale = language === "fr" ? "fr-FR" : "en-GB";
  const euros = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(n);
  const results = useMemo(() => suggestAlternatives(subscriptions, language), [subscriptions, language]);

  const per = { month: text("per month", "par mois"), year: text("per year", "par an"), four_weeks: text("every 4 weeks", "toutes les 4 semaines") };
  const cycle: Record<TrackedSubscription["frequency"], string> = {
    weekly: text("per week", "par semaine"), monthly: per.month, quarterly: text("per quarter", "par trimestre"), yearly: per.year, one_time: "",
  };

  if (!results.length) {
    return (
      <p className="cb-muted mt-2 text-[12px]">
        {subscriptions.length
          ? text("No cheaper offer found for your current subscriptions.", "Aucune offre moins chère trouvée pour vos abonnements actuels.")
          : text("Add a subscription and cheaper offers will show up here.", "Ajoutez un abonnement et les offres moins chères s’afficheront ici.")}
      </p>
    );
  }

  return (
    <>
      <ul className="m-0 mt-3 list-none divide-y divide-[var(--cb-line)] p-0">
        {results.map(({ sub, offers }) => (
          <li key={sub.id} className="grid min-w-0 gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="flex min-w-0 items-center gap-3 self-start md:py-1.5">
              <SubscriptionLogo name={sub.name} className="h-10 w-10 shrink-0 rounded-[12px]" />
              <div className="min-w-0">
                <h3 className="truncate text-[13px] font-semibold">{sub.name}</h3>
                <p className="cb-faint text-[11px]">{euros(sub.amount)} {cycle[sub.frequency]}</p>
              </div>
            </div>
            <ul className="m-0 min-w-0 list-none p-0">
              {offers.map((offer) => (
                <li key={offer.name}>
                  <a
                    href={offer.url}
                    target="_blank"
                    rel="noreferrer"
                    className="-mx-2 grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl max-sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)] max-sm:items-start px-2 py-2 hover:bg-[var(--cb-well)]"
                  >
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                        <span className="sm:truncate">{offer.name}</span>
                        <ExternalLink size={12} className="cb-faint shrink-0" aria-hidden="true" />
                        <span className="sr-only">{text("(opens in a new tab)", "(nouvel onglet)")}</span>
                      </span>
                      <span className="cb-muted block text-[11.5px]">{offer.note}</span>
                    </span>
                    <span className="text-right tabular-nums max-[23.4rem]:max-w-[130px]">
                      <span className="block text-[13px] font-semibold">
                        {text(`Save ${euros(offer.yearlySaving)} a year`, `${euros(offer.yearlySaving)} d’économie par an`)}
                      </span>
                      <span className="cb-faint block text-[11px]">{offer.price === 0 ? text("Free", "Gratuit") : `${euros(offer.price)} ${per[offer.per]}`}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="cb-faint text-[11px] leading-5">
        {text("Public prices in France collected on", "Prix publics en France relevés le")} {new Date(`${PRICES_CHECKED_ON}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}
        {text(", excluding promotions. Check the price on the provider’s site before switching.", ", hors promotions. Vérifiez le prix sur le site du fournisseur avant de changer.")}
      </p>
    </>
  );
}
