import type { AppLanguage } from "../context/LanguageContext";

interface LocalizableNotification {
  alert_type: string;
  title: string;
  message: string | null;
}

/** `days` is missing when the French text says "aujourd'hui". */
const englishTiming = (days?: string) => (!days ? "today" : days === "1" ? "tomorrow" : `in ${days} days`);

export function localizeNotification(
  notification: LocalizableNotification,
  language: AppLanguage,
): { title: string; message: string | null } {
  const message = notification.message ?? "";

  if (notification.alert_type === "trial_ending") {
    const match = message.match(/^La période d'essai de (.+) se termine (aujourd['’]hui|dans (\d+) jours?)\.?$/i);
    if (language === "en") {
      const timing = match ? englishTiming(match[3]) : null;
      return {
        title: "Trial ending soon",
        message: match ? `The ${match[1]} trial ends ${timing}.` : message || null,
      };
    }
    return { title: "Fin d’essai bientôt", message: message || null };
  }

  if (notification.alert_type === "renewal") {
    const match = message.match(/^(.+) sera renouvelé (aujourd['’]hui|dans (\d+) jours?) pour (.+?)\.?$/i);
    if (language === "en") {
      const timing = match ? englishTiming(match[3]) : null;
      return {
        title: "Upcoming renewal",
        message: match ? `${match[1]} will renew ${timing} for ${match[4]}.` : message || null,
      };
    }
    return { title: "Renouvellement imminent", message: message || null };
  }

  if (notification.alert_type === "price_increase" || notification.alert_type === "price_decrease") {
    const match = message.match(/^Le prix de (.+) (est passé|a baissé) de (.+) à (.+) selon les opérations bancaires importées\.?$/i);
    if (language === "en" && match) {
      const verb = notification.alert_type === "price_increase" ? "increased" : "decreased";
      return {
        title: notification.alert_type === "price_increase" ? "Subscription price increased" : "Subscription price decreased",
        message: `${match[1]} ${verb} from ${match[3]} to ${match[4]} according to your imported bank transactions.`,
      };
    }
    return {
      title: notification.alert_type === "price_increase" ? "Hausse de prix détectée" : "Baisse de prix détectée",
      message: message || null,
    };
  }

  if (notification.alert_type === "alternative_found") {
    const automatic = message.match(/^Offre moins chère pour (.+) : (.+) revient à (.+)\/mois, économie estimée de (.+)\/mois\. Prix public en France relevé le (.+)\. Vérifiez les conditions et le prix final sur le site\.$/i);
    if (language === "en" && automatic) {
      return {
        title: "Cheaper alternative available",
        message: `A lower-cost offer for ${automatic[1]} is available: ${automatic[2]} averages ${automatic[3]}/month, with estimated savings of ${automatic[4]}/month. Public price in France checked on ${automatic[5]}. Verify terms and the final price on the provider’s site.`,
      };
    }

    const manual = message.match(/^Alternative moins chère pour (.+) : (.+) revient à (.+)\/mois, soit (.+) d’économie estimée par mois\. Prix saisi manuellement, non vérifié\.$/i);
    if (language === "en" && manual) {
      return {
        title: "Cheaper alternative saved",
        message: `A lower-cost alternative for ${manual[1]} was saved: ${manual[2]} is estimated at ${manual[3]}/month, around ${manual[4]} less per month. Price entered manually and not verified.`,
      };
    }
    return {
      title: language === "en" ? "Cheaper alternative available" : "Offre moins chère disponible",
      message: message || null,
    };
  }

  if (notification.alert_type === "general" && notification.title === "Household bill due soon" && language === "fr") {
    const match = message.match(/^(.+) is due on (.+) for (.+?)\.?$/i);
    return {
      title: "Facture du foyer bientôt due",
      message: match ? `${match[1]} arrive à échéance le ${match[2]} pour ${match[3]}.` : message || null,
    };
  }

  return { title: notification.title, message: notification.message };
}
