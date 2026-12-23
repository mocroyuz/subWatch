import { supabase } from "../lib/supabase";

export type BillCycle = "weekly" | "monthly" | "quarterly" | "yearly";
export type BillStatus = "active" | "paid" | "cancelled";

export interface Bill {
  id: string;
  user_id: string;
  title: string;
  provider: string | null;
  amount: number;
  currency: string;
  billing_cycle: BillCycle;
  due_date: string | null;
  category: string;
  website_url: string | null;
  status: BillStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AlternativeSuggestion {
  id: string;
  subscription_id: string;
  provider_name: string;
  estimated_amount: number | null;
  currency: string;
  billing_cycle: BillCycle;
  website_url: string | null;
  compatibility_score: number | null;
  notes: string | null;
  source_url: string | null;
  source_checked_at: string | null;
  source_label: string | null;
  created_at: string;
}

export interface ImportedTransactionInput {
  transaction_date: string;
  description: string;
  merchant_key: string;
  amount: number;
  currency: string;
  direction: "debit" | "credit";
  fingerprint: string;
}

export interface ImportedTransaction extends ImportedTransactionInput {
  id: string;
  created_at: string;
}

async function currentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Connecte-toi pour utiliser cette fonctionnalité.");
  return data.user;
}

export async function listBills(): Promise<Bill[]> {
  const user = await currentUser();
  const { data, error } = await supabase.from("bills").select("*").eq("user_id", user.id).order("due_date", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Bill[];
}

export async function saveBill(input: Omit<Bill, "id" | "user_id" | "created_at" | "updated_at"> & { id?: string }): Promise<Bill> {
  const user = await currentUser();
  const payload = {
    title: input.title.trim(),
    provider: input.provider?.trim() || null,
    amount: input.amount,
    currency: input.currency.toUpperCase(),
    billing_cycle: input.billing_cycle,
    due_date: input.due_date || null,
    category: input.category.trim() || "Other",
    website_url: input.website_url?.trim() || null,
    status: input.status,
    notes: input.notes?.trim() || null,
  };
  if (!payload.title || !Number.isFinite(payload.amount) || payload.amount <= 0) {
    throw new Error("Indique un nom et un montant supérieur à zéro.");
  }
  if (input.id) {
    const { data, error } = await supabase.from("bills").update(payload)
      .eq("id", input.id).eq("user_id", user.id).select("*").single();
    if (error) throw error;
    return data as Bill;
  }
  const { data, error } = await supabase.from("bills")
    .insert({ ...payload, user_id: user.id }).select("*").single();
  if (error) throw error;
  return data as Bill;
}

export async function deleteBill(id: string): Promise<void> {
  const user = await currentUser();
  const { error } = await supabase.from("bills").delete().eq("id", id).eq("user_id", user.id);
  if (error) throw error;
}

export async function listAlternativeSuggestions(): Promise<AlternativeSuggestion[]> {
  const user = await currentUser();
  const { data, error } = await supabase.from("alternative_suggestions").select("*")
    .eq("user_id", user.id).order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as AlternativeSuggestion[];
}

export async function saveAlternativeSuggestion(input: {
  subscriptionId: string;
  providerName: string;
  estimatedAmount: number;
  currency: string;
  billingCycle: BillCycle;
  websiteUrl: string;
  compatibilityScore: number;
  notes: string;
  sourceChecked: boolean;
}): Promise<void> {
  const user = await currentUser();
  const websiteUrl = input.websiteUrl.trim();
  const { data: subscription, error: subscriptionError } = await supabase
    .from("subscriptions")
    .select("service_name,amount,currency,billing_cycle")
    .eq("id", input.subscriptionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (subscriptionError) throw subscriptionError;
  if (!input.providerName.trim() || !Number.isFinite(input.estimatedAmount) || input.estimatedAmount <= 0) {
    throw new Error("Renseigne le nom du service et un prix valide.");
  }
  if (!/^https?:\/\//i.test(websiteUrl)) {
    throw new Error("Ajoute le lien du site officiel ou de la page tarifaire.");
  }
  const { error } = await supabase.from("alternative_suggestions").insert({
    user_id: user.id,
    subscription_id: input.subscriptionId,
    provider_name: input.providerName.trim(),
    estimated_amount: input.estimatedAmount,
    currency: input.currency.toUpperCase(),
    billing_cycle: input.billingCycle,
    website_url: websiteUrl,
    source_url: websiteUrl,
    source_checked_at: input.sourceChecked ? new Date().toISOString() : null,
    source_label: input.sourceChecked ? "Checked by user on the linked website" : "User-supplied link — not verified",
    compatibility_score: Math.max(0, Math.min(100, Math.round(input.compatibilityScore))),
    notes: input.notes.trim() || null,
  });
  if (error) throw error;

  if (subscription && subscription.currency.toUpperCase() === input.currency.toUpperCase()) {
    const monthlyFactor: Record<string, number> = {
      weekly: 52 / 12,
      monthly: 1,
      quarterly: 1 / 3,
      yearly: 1 / 12,
      one_time: 0,
    };
    const currentMonthly = Number(subscription.amount) * (monthlyFactor[subscription.billing_cycle] ?? 0);
    const alternativeMonthly = input.estimatedAmount * monthlyFactor[input.billingCycle];
    const monthlySaving = currentMonthly - alternativeMonthly;

    if (monthlySaving > 0) {
      const preferences = user.user_metadata?.notification_preferences as Record<string, unknown> | undefined;
      const enabled = typeof preferences?.cheaper_alternative_reminders === "boolean"
        ? preferences.cheaper_alternative_reminders
        : true;
      if (enabled) {
        const formatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: input.currency.toUpperCase() });
        const message = `Alternative moins chère pour ${subscription.service_name} : ${input.providerName.trim()} revient à ${formatter.format(alternativeMonthly)}/mois, soit ${formatter.format(monthlySaving)} d’économie estimée par mois. Prix saisi manuellement, non vérifié.`;
        const keyProvider = input.providerName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const dedupeKey = `alternative:${input.subscriptionId}:${keyProvider}:${input.estimatedAmount}:${input.currency.toUpperCase()}:${input.billingCycle}`;
        const { error: alertError } = await supabase.from("alerts").insert({
          user_id: user.id,
          subscription_id: input.subscriptionId,
          alert_type: "alternative_found",
          title: "Alternative moins chère enregistrée",
          message,
          dedupe_key: dedupeKey,
        });
        if (alertError && alertError.code !== "23505") throw alertError;
      }
    }
  }
}

export async function saveImportedTransactions(rows: ImportedTransactionInput[]): Promise<number> {
  if (!rows.length) return 0;
  const user = await currentUser();
  const payload = rows.slice(0, 10000).map((row) => ({
    ...row,
    user_id: user.id,
    description: row.description.slice(0, 250),
    merchant_key: row.merchant_key.slice(0, 120),
  }));
  const { data, error } = await supabase.from("imported_transactions")
    .upsert(payload, { onConflict: "user_id,fingerprint", ignoreDuplicates: true })
    .select("id");
  if (error) throw error;
  return data?.length ?? 0;
}

export async function listImportedTransactions(): Promise<ImportedTransaction[]> {
  const user = await currentUser();
  const { data, error } = await supabase.from("imported_transactions")
    .select("id,transaction_date,description,merchant_key,amount,currency,direction,fingerprint,created_at")
    .eq("user_id", user.id).order("transaction_date", { ascending: false }).limit(10000);
  if (error) throw error;
  return (data ?? []) as ImportedTransaction[];
}
