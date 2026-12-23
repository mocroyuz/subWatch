import type { AppLanguage } from "../context/LanguageContext";

interface LocalizableNotification {
  alert_type: string;
  title: string;
  message: string | null;
}

export function localizeNotification(
  notification: LocalizableNotification,
  language: AppLanguage,
): { title: string; message: string | null } {
  if (language === "fr") {
    return { title: notification.title, message: notification.message };
  }

  const message = notification.message ?? "";

  if (notification.alert_type === "trial_ending") {
    const match = message.match(/^La période d'essai de (.+) se termine (aujourd'hui|dans (\\d+) jours)\\.?$/i);
    if (match) {
      const timing = match[2] === "aujourd'hui" ? "today" : `in ${match[3]} days`;
      return {
        title: "Trial ending soon",
        message: `The ${match[1]} trial ends ${timing}.`,
      };
    }
    return { title: "Trial ending soon", message: message || null };
  }

  if (notification.alert_type === "renewal") {
    const match = message.match(/^(.+) sera renouvelé (aujourd'hui|dans (\\d+) jours) pour (.+)\\.?$/i);
    if (match) {
      const timing = match[2] === "aujourd'hui" ? "today" : `in ${match[3]} days`;
      return {
        title: "Upcoming renewal",
        message: `${match[1]} will renew ${timing} for ${match[4]}.`,
      };
    }
    return { title: "Upcoming renewal", message: message || null };
  }

  if (notification.alert_type === "alternative_found") {
    return {
      title: "Cheaper alternative found",
      message: message || null,
    };
  }

  return { title: notification.title, message: notification.message };
}
