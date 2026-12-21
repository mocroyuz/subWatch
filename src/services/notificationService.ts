import { supabase } from "../lib/supabase";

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

async function currentUserId() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Connecte-toi pour consulter tes notifications.");
  return data.user.id;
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
  const userId = await currentUserId();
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
    .in("status", ["active", "trial"])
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

export async function recordPriceChangeNotification(input: {
  subscriptionId: string;
  name: string;
  oldAmount: number;
  newAmount: number;
  currency: string;
}) {
  if (input.oldAmount === input.newAmount) return;
  const userId = await currentUserId();
  const decreased = input.newAmount < input.oldAmount;
  const format = (amount: number) => new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: input.currency || "EUR",
  }).format(amount);
  const day = new Date().toISOString().slice(0, 10);
  const { error } = await supabase.from("alerts").insert({
    user_id: userId,
    subscription_id: input.subscriptionId,
    alert_type: decreased ? "price_decrease" : "price_increase",
    title: decreased ? "Prix enregistré en baisse" : "Prix enregistré en hausse",
    message: `Le montant enregistré pour ${input.name} est passé de ${format(input.oldAmount)} à ${format(input.newAmount)}.`,
    dedupe_key: `manual-price:${input.subscriptionId}:${input.oldAmount}:${input.newAmount}:${day}`,
  });
  if (error && error.code !== "23505") throw error;
}
