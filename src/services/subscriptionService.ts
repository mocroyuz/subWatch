import { supabase } from "../lib/supabase";
import type { TrackedSubscription, TrackedSubscriptionCycle } from "../types";
import { recordPriceChangeNotification } from "./notificationService";

export type NewTrackedSubscriptionInput = {
  name: string;
  amount: number;
  currency: string;
  note: string;
  frequency: TrackedSubscriptionCycle;
  /** undefined keeps what is stored, null clears it. */
  lastPaymentDate?: string | null;
  nextRenewal?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  calendarColor?: string | null;
  status?: TrackedSubscription["status"];
};

type SubscriptionRow = {
  id: string;
  user_id: string;
  service_name: string;
  amount: number | string;
  currency: string;
  billing_cycle: TrackedSubscriptionCycle;
  notes: string | null;
  status: TrackedSubscription["status"];
  next_renewal: string | null;
  last_payment_date: string | null;
  subscription_start_date: string | null;
  subscription_end_date: string | null;
  calendar_color: string | null;
};

const SELECT_COLUMNS = "id,user_id,service_name,amount,currency,billing_cycle,notes,status,next_renewal,last_payment_date,subscription_start_date,subscription_end_date,calendar_color";

const SUBSCRIPTION_CACHE_TTL_MS = 20_000;

type SubscriptionCache = {
  userId: string;
  fetchedAt: number;
  data: TrackedSubscription[];
};

let subscriptionCache: SubscriptionCache | null = null;
let subscriptionCacheVersion = 0;
const subscriptionRequests = new Map<string, Promise<TrackedSubscription[]>>();

/** Call after a subscription write so other pages do not reuse an old snapshot. */
export function invalidateTrackedSubscriptionsCache(userId?: string) {
  subscriptionCacheVersion += 1;
  if (!userId || subscriptionCache?.userId === userId) subscriptionCache = null;
  subscriptionRequests.clear();
}

function copySubscriptions(items: TrackedSubscription[]) {
  return items.map((item) => ({ ...item }));
}

function normalizeName(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase();
}

function mapSubscription(row: SubscriptionRow): TrackedSubscription {
  return {
    id: row.id,
    name: row.service_name,
    amount: Number(row.amount),
    currency: row.currency,
    note: row.notes ?? "",
    frequency: row.billing_cycle,
    status: row.status,
    nextRenewal: row.next_renewal,
    lastPaymentDate: row.last_payment_date,
    startDate: row.subscription_start_date,
    endDate: row.subscription_end_date,
    calendarColor: row.calendar_color,
  };
}

async function getSignedInUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Connecte-toi pour enregistrer tes abonnements.");
  return data.user;
}

export async function listTrackedSubscriptions(): Promise<TrackedSubscription[]> {
  const user = await getSignedInUser();
  const now = Date.now();

  if (
    subscriptionCache?.userId === user.id &&
    now - subscriptionCache.fetchedAt < SUBSCRIPTION_CACHE_TTL_MS
  ) {
    return copySubscriptions(subscriptionCache.data);
  }

  const version = subscriptionCacheVersion;
  const requestKey = `${user.id}:${version}`;
  const existingRequest = subscriptionRequests.get(requestKey);
  if (existingRequest) return copySubscriptions(await existingRequest);

  const request = (async () => {
    const { data, error } = await supabase
      .from("subscriptions")
      .select(SELECT_COLUMNS)
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (error) throw error;

    const mapped = ((data ?? []) as SubscriptionRow[]).map(mapSubscription);
    // A write may have happened while the SELECT was in flight. Never cache that stale response.
    if (version === subscriptionCacheVersion) {
      subscriptionCache = { userId: user.id, fetchedAt: Date.now(), data: mapped };
    }
    return mapped;
  })();

  subscriptionRequests.set(requestKey, request);
  try {
    return copySubscriptions(await request);
  } finally {
    if (subscriptionRequests.get(requestKey) === request) subscriptionRequests.delete(requestKey);
  }
}

export async function updateTrackedSubscriptionAmount(
  id: string,
  amount: number,
): Promise<TrackedSubscription> {
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
    throw new Error("Entre un prix valide.");
  }

  const user = await getSignedInUser();
  const { data: before, error: beforeError } = await supabase
    .from("subscriptions")
    .select("service_name,amount,currency")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();
  if (beforeError) throw beforeError;
  const { data, error } = await supabase
    .from("subscriptions")
    .update({ amount: Math.round(amount * 100) / 100 })
    .eq("id", id)
    .eq("user_id", user.id)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  if (!data) throw new Error("Le prix n'a pas pu être mis à jour.");
  invalidateTrackedSubscriptionsCache(user.id);
  await recordPriceChangeNotification({
    subscriptionId: id,
    name: before.service_name,
    oldAmount: Number(before.amount),
    newAmount: Number(data.amount),
    currency: data.currency,
  });
  return mapSubscription(data as SubscriptionRow);
}

export async function updateTrackedSubscriptionRenewal(
  id: string,
  nextRenewal: string | null,
): Promise<TrackedSubscription> {
  const user = await getSignedInUser();
  const { data, error } = await supabase
    .from("subscriptions")
    .update({ next_renewal: nextRenewal })
    .eq("id", id)
    .eq("user_id", user.id)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  invalidateTrackedSubscriptionsCache(user.id);
  return mapSubscription(data as SubscriptionRow);
}

export async function deleteTrackedSubscription(id: string): Promise<void> {
  const user = await getSignedInUser();
  const { data, error } = await supabase
    .from("subscriptions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("L'abonnement n'a pas pu être supprimé.");
  }
  invalidateTrackedSubscriptionsCache(user.id);
}

export async function saveTrackedSubscription(
  input: NewTrackedSubscriptionInput,
): Promise<{ subscription: TrackedSubscription; replaced: boolean }> {
  const user = await getSignedInUser();
  const name = input.name.replace(/\s+/g, " ").trim();
  const currency = input.currency.trim().toUpperCase();

  if (!name) throw new Error("Choisis un service avant de l'enregistrer.");
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("Entre un montant valide.");
  }
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error("Choisis une devise valide.");
  if (input.startDate && input.endDate && input.endDate < input.startDate) throw new Error("La fin de période doit être après le début.");
  if (input.calendarColor && !/^#[0-9a-f]{6}$/i.test(input.calendarColor)) throw new Error("Couleur de calendrier invalide.");

  const { data: currentRows, error: currentError } = await supabase
    .from("subscriptions")
    .select("id,service_name,amount,currency")
    .eq("user_id", user.id);

  if (currentError) throw currentError;

  const existing = (currentRows ?? []).find(
    (row) => normalizeName(row.service_name) === normalizeName(name),
  );

  const payload = {
    service_name: name,
    amount: input.amount,
    currency,
    billing_cycle: input.frequency,
    notes: input.note.trim() || null,
    status: input.status ?? "active",
    // A newly reported payment restarts the schedule, so the older next date is dropped.
    ...(input.lastPaymentDate !== undefined
      ? { last_payment_date: input.lastPaymentDate, ...(input.lastPaymentDate ? { next_renewal: null } : {}) }
      : {}),
    ...(input.nextRenewal !== undefined ? { next_renewal: input.nextRenewal } : {}),
    ...(input.startDate !== undefined ? { subscription_start_date: input.startDate } : {}),
    ...(input.endDate !== undefined ? { subscription_end_date: input.endDate } : {}),
    ...(input.calendarColor !== undefined ? { calendar_color: input.calendarColor } : {}),
  };

  let savedRow: SubscriptionRow | null = null;

  if (existing) {
    const { data, error } = await supabase
      .from("subscriptions")
      .update(payload)
      .eq("id", existing.id)
      .eq("user_id", user.id)
      .select(SELECT_COLUMNS)
      .single();
    if (error) throw error;
    savedRow = data as SubscriptionRow;
  } else {
    const { data, error } = await supabase
      .from("subscriptions")
      .insert({ ...payload, user_id: user.id })
      .select(SELECT_COLUMNS)
      .single();
    if (error) throw error;
    savedRow = data as SubscriptionRow;
  }

  if (!savedRow) throw new Error("L'abonnement n'a pas pu être enregistré.");
  invalidateTrackedSubscriptionsCache(user.id);

  if (existing && Number(existing.amount) !== Number(savedRow.amount)) {
    await recordPriceChangeNotification({
      subscriptionId: savedRow.id,
      name: savedRow.service_name,
      oldAmount: Number(existing.amount),
      newAmount: Number(savedRow.amount),
      currency: savedRow.currency,
    });
  }

  return {
    subscription: mapSubscription(savedRow),
    replaced: Boolean(existing),
  };
}


export async function updateTrackedSubscriptionStatus(
  id: string,
  status: TrackedSubscription["status"],
): Promise<TrackedSubscription> {
  const user = await getSignedInUser();
  const { data, error } = await supabase
    .from("subscriptions")
    .update({ status })
    .eq("id", id)
    .eq("user_id", user.id)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  if (!data) throw new Error("Le statut de l'abonnement n'a pas pu être mis à jour.");
  invalidateTrackedSubscriptionsCache(user.id);
  return mapSubscription(data as SubscriptionRow);
}
