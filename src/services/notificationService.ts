import { supabase } from "../lib/supabase";
import { PRICES_CHECKED_ON, suggestAlternatives } from "../lib/alternatives";
import type { TrackedSubscription } from "../types";

export type NotificationType =
  | "price_increase"
  | "price_decrease"
  | "renewal"
  | "trial_ending"
  | "alternative_found"
  | "general";

export interface AppNotification {
  id: string;
  subscription_id: string | null;
  alert_type: NotificationType;
  title: string;
  message: string | null;
  read_at: string | null;
  created_at: string;
}

async function currentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Connecte-toi pour consulter tes notifications.");
  return data.user;
}

async function currentUserId() {
  return (await currentUser()).id;
}

export interface NotificationPreferences {
  renewal_reminders: boolean;
  trial_ending_reminders: boolean;
  bill_due_reminders: boolean;
  price_increase_reminders: boolean;
  price_decrease_reminders: boolean;
  cheaper_alternative_reminders: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  renewal_reminders: true,
  trial_ending_reminders: true,
  bill_due_reminders: true,
  price_increase_reminders: true,
  price_decrease_reminders: true,
  cheaper_alternative_reminders: true,
};

function normalizeNotificationPreferences(value: unknown): NotificationPreferences {
  const stored = value && typeof value === "object"
    ? value as Record<string, unknown>
    : {};

  return {
    renewal_reminders: typeof stored.renewal_reminders === "boolean" ? stored.renewal_reminders : DEFAULT_NOTIFICATION_PREFERENCES.renewal_reminders,
    trial_ending_reminders: typeof stored.trial_ending_reminders === "boolean" ? stored.trial_ending_reminders : DEFAULT_NOTIFICATION_PREFERENCES.trial_ending_reminders,
    bill_due_reminders: typeof stored.bill_due_reminders === "boolean" ? stored.bill_due_reminders : DEFAULT_NOTIFICATION_PREFERENCES.bill_due_reminders,
    price_increase_reminders: typeof stored.price_increase_reminders === "boolean" ? stored.price_increase_reminders : DEFAULT_NOTIFICATION_PREFERENCES.price_increase_reminders,
    price_decrease_reminders: typeof stored.price_decrease_reminders === "boolean" ? stored.price_decrease_reminders : DEFAULT_NOTIFICATION_PREFERENCES.price_decrease_reminders,
    cheaper_alternative_reminders: typeof stored.cheaper_alternative_reminders === "boolean" ? stored.cheaper_alternative_reminders : DEFAULT_NOTIFICATION_PREFERENCES.cheaper_alternative_reminders,
  };
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const user = await currentUser();
  return normalizeNotificationPreferences(user.user_metadata?.notification_preferences);
}

export async function saveNotificationPreferences(preferences: NotificationPreferences): Promise<void> {
  const { error } = await supabase.auth.updateUser({
    data: { notification_preferences: preferences },
  });
  if (error) throw error;
}

export async function ensureCheaperAlternativeNotifications(subscriptions: TrackedSubscription[]): Promise<void> {
  const user = await currentUser();
  const preferences = normalizeNotificationPreferences(user.user_metadata?.notification_preferences);
  if (!preferences.cheaper_alternative_reminders || !subscriptions.length) return;

  // Offers come from the same France price list displayed on the Subscriptions page.
  // Prices are public estimates; the notification does not claim independent checkout verification.
  const recommendations = suggestAlternatives(subscriptions, "fr")
    .map(({ sub, offers }) => ({ sub, offer: offers[0] }))
    .filter((entry) => Boolean(entry.offer));

  if (!recommendations.length) return;

  const keys = recommendations.map(({ sub, offer }) => {
    const offerKey = offer!.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return `automatic-alternative:${sub.id}:${PRICES_CHECKED_ON}:${offerKey}`;
  });
  const { data: existing, error: existingError } = await supabase
    .from("alerts")
    .select("dedupe_key")
    .eq("user_id", user.id)
    .in("dedupe_key", keys);
  if (existingError) throw existingError;
  const seen = new Set((existing ?? []).map((row) => row.dedupe_key));

  const rows = recommendations.flatMap(({ sub, offer }) => {
    if (!offer) return [];
    const offerKey = offer.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const dedupeKey = `automatic-alternative:${sub.id}:${PRICES_CHECKED_ON}:${offerKey}`;
    if (seen.has(dedupeKey)) return [];

    const monthlyFactor = { month: 1, year: 1 / 12, four_weeks: 13 / 12 } as const;
    const monthlyPrice = offer.price * monthlyFactor[offer.per];
    const formatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
    return [{
      user_id: user.id,
      subscription_id: sub.id,
      alert_type: "alternative_found",
      title: "Alternative moins chère disponible",
      message: `Offre moins chère pour ${sub.name} : ${offer.name} revient à ${formatter.format(monthlyPrice)}/mois, économie estimée de ${formatter.format(offer.monthlySaving)}/mois. Prix public en France relevé le ${PRICES_CHECKED_ON}. Vérifiez les conditions et le prix final sur le site.`,
      dedupe_key: dedupeKey,
    }];
  });

  if (rows.length) {
    const { error } = await supabase.from("alerts").insert(rows);
    if (error && error.code !== "23505") throw error;
  }
}

export async function createSubscriptionPriceChangeAlert(input: {
  subscriptionId: string;
  serviceName: string;
  previousAmount: number;
  newAmount: number;
  currency: string;
  detectedOn?: string | null;
}): Promise<void> {
  if (!Number.isFinite(input.previousAmount) || !Number.isFinite(input.newAmount) ||
      input.previousAmount <= 0 || input.newAmount <= 0 ||
      input.previousAmount === input.newAmount ||
      input.currency.length !== 3) return;

  const user = await currentUser();
  const preferences = normalizeNotificationPreferences(user.user_metadata?.notification_preferences);
  const increased = input.newAmount > input.previousAmount;
  if (increased ? !preferences.price_increase_reminders : !preferences.price_decrease_reminders) return;

  const formatter = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: input.currency.toUpperCase(),
  });
  const previous = formatter.format(input.previousAmount);
  const next = formatter.format(input.newAmount);
  const title = increased ? "Hausse de prix détectée" : "Baisse de prix détectée";
  const message = increased
    ? `Le prix de ${input.serviceName} est passé de ${previous} à ${next} selon les opérations bancaires importées.`
    : `Le prix de ${input.serviceName} a baissé de ${previous} à ${next} selon les opérations bancaires importées.`;
  const eventDate = input.detectedOn || new Date().toISOString().slice(0, 10);
  const dedupeKey = `imported-price:${input.subscriptionId}:${eventDate}:${input.previousAmount}:${input.newAmount}:${input.currency.toUpperCase()}`;

  const { error } = await supabase.from("alerts").insert({
    user_id: user.id,
    subscription_id: input.subscriptionId,
    alert_type: increased ? "price_increase" : "price_decrease",
    title,
    message,
    dedupe_key: dedupeKey,
  });
  if (error && error.code !== "23505") throw error;
}

export async function listNotifications(): Promise<AppNotification[]> {
  const userId = await currentUserId();
  const { data, error } = await supabase
    .from("alerts")
    .select("id,subscription_id,alert_type,title,message,read_at,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) throw error;
  return (data ?? []) as AppNotification[];
}

export async function markNotificationRead(id: string) {
  const userId = await currentUserId();
  const { error } = await supabase
    .from("alerts")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw error;
}

export async function markAllNotificationsRead() {
  const userId = await currentUserId();
  const { error } = await supabase
    .from("alerts")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw error;
}

export async function ensureUpcomingRenewalNotifications() {
  const user = await currentUser();
  const userId = user.id;
  const preferences = normalizeNotificationPreferences(user.user_metadata?.notification_preferences);
  const statuses: string[] = [];
  if (preferences.renewal_reminders) statuses.push("active");
  if (preferences.trial_ending_reminders) statuses.push("trial");
  if (!statuses.length) return;

  const today = new Date();
  const end = new Date(today);
  end.setDate(end.getDate() + 3);
  const isoDate = (date: Date) => [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  const startDate = isoDate(today);
  const endDate = isoDate(end);

  const { data: subscriptions, error } = await supabase
    .from("subscriptions")
    .select("id,service_name,next_renewal,amount,currency,status")
    .eq("user_id", userId)
    .in("status", statuses)
    .gte("next_renewal", startDate)
    .lte("next_renewal", endDate);
  if (error) throw error;
  if (!subscriptions?.length) return;

  const keys = subscriptions.map((sub) => `renewal:${sub.id}:${sub.next_renewal}`);
  const { data: existing, error: existingError } = await supabase
    .from("alerts")
    .select("dedupe_key")
    .eq("user_id", userId)
    .in("dedupe_key", keys);
  if (existingError) throw existingError;
  const seen = new Set((existing ?? []).map((row) => row.dedupe_key));

  const rows = subscriptions.flatMap((sub) => {
    const dedupeKey = `renewal:${sub.id}:${sub.next_renewal}`;
    if (seen.has(dedupeKey)) return [];
    const days = Math.max(0, Math.ceil(
      (new Date(`${sub.next_renewal}T00:00:00`).getTime() -
        new Date(`${startDate}T00:00:00`).getTime()) / 86400000,
    ));
    const amount = new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: sub.currency || "EUR",
    }).format(Number(sub.amount));
    const isTrial = sub.status === "trial";
    return [{
      user_id: userId,
      subscription_id: sub.id,
      alert_type: isTrial ? "trial_ending" : "renewal",
      title: isTrial ? "Fin d'essai bientôt" : "Renouvellement imminent",
      message: isTrial
        ? `La période d'essai de ${sub.service_name} se termine ${days === 0 ? "aujourd'hui" : `dans ${days} jours`}.`
        : `${sub.service_name} sera renouvelé ${days === 0 ? "aujourd'hui" : `dans ${days} jours`} pour ${amount}.`,
      dedupe_key: dedupeKey,
    }];
  });

  if (rows.length) {
    const { error: insertError } = await supabase.from("alerts").insert(rows);
    if (insertError && insertError.code !== "23505") throw insertError;
  }
}

export function subscribeToNotifications(userId: string, onChange: () => void) {
  const channel = supabase
    .channel(`alerts:${userId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "alerts", filter: `user_id=eq.${userId}` },
      onChange,
    )
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}
