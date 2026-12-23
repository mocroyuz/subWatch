import { supabase } from "../lib/supabase";
import type { TrackedSubscription } from "../types";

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

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export interface Household {
  id: string;
  owner_id: string;
  name: string;
  created_at: string;
}

export interface HouseholdMember {
  id: string;
  household_id: string;
  owner_id: string;
  user_id: string | null;
  invite_email: string;
  role: "owner" | "member";
  joined_at: string | null;
}

export interface HouseholdInvite {
  id: string;
  household_id: string;
  owner_id: string;
  household_name: string;
  invite_email: string;
  expires_at: string;
  accepted_at: string | null;
}

export interface SharedSubscription {
  id: string;
  household_id: string;
  created_by: string;
  source_subscription_id: string | null;
  member_name: string;
  service_name: string;
  amount: number;
  currency: string;
  billing_cycle: BillCycle;
  next_renewal: string | null;
  shared_at: string;
}

export async function listMyHousehold(): Promise<{ household: Household | null; members: HouseholdMember[]; invites: HouseholdInvite[] }> {
  const user = await currentUser();
  const { data: memberships, error: memberError } = await supabase.from("household_members")
    .select("id,household_id,owner_id,user_id,invite_email,role,joined_at")
    .eq("user_id", user.id).limit(1);
  if (memberError) throw memberError;
  let household: Household | null = null;
  let members: HouseholdMember[] = [];
  let invites: HouseholdInvite[] = [];
  const membership = (memberships ?? [])[0] as HouseholdMember | undefined;
  if (membership) {
    const { data, error } = await supabase.from("households").select("id,owner_id,name,created_at").eq("id", membership.household_id).maybeSingle();
    if (error) throw error;
    household = (data ?? null) as Household | null;
    const { data: shareMembers, error: shareError } = await supabase.from("household_members")
      .select("id,household_id,owner_id,user_id,invite_email,role,joined_at")
      .eq("household_id", membership.household_id).order("created_at", { ascending: true });
    if (shareError) throw shareError;
    members = (shareMembers ?? []) as HouseholdMember[];
    const { data: inviteRows, error: inviteError } = await supabase.from("household_invites")
      .select("id,household_id,owner_id,household_name,invite_email,expires_at,accepted_at")
      .eq("household_id", membership.household_id).order("created_at", { ascending: false });
    if (!inviteError) invites = (inviteRows ?? []) as HouseholdInvite[];
  }
  return { household, members, invites };
}

export async function createHousehold(name: string): Promise<Household> {
  const user = await currentUser();
  const cleanName = name.trim();
  if (!cleanName) throw new Error("Donne un nom à ton espace familial.");
  const { data, error } = await supabase.from("households").insert({ owner_id: user.id, name: cleanName }).select("*").single();
  if (error) throw error;
  const { error: memberError } = await supabase.from("household_members").insert({
    household_id: data.id,
    owner_id: user.id,
    user_id: user.id,
    invite_email: user.email ?? "",
    role: "owner",
    joined_at: new Date().toISOString(),
  });
  if (memberError) throw memberError;
  return data as Household;
}

export async function createHouseholdInvite(household: Household, email: string): Promise<string> {
  const user = await currentUser();
  const inviteEmail = email.trim().toLowerCase();
  if (!inviteEmail.includes("@")) throw new Error("Entre une adresse e-mail valide.");
  const token = randomToken();
  const tokenHash = await sha256(token);
  const { error } = await supabase.from("household_invites").insert({
    household_id: household.id,
    owner_id: user.id,
    household_name: household.name,
    invite_email: inviteEmail,
    token_hash: tokenHash,
    expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
  });
  if (error) throw error;
  return token;
}

export async function acceptHouseholdInvite(token: string): Promise<void> {
  const user = await currentUser();
  if (!user.email) throw new Error("Ton compte doit avoir une adresse e-mail pour accepter une invitation.");
  const tokenHash = await sha256(token.trim());
  const { data: invite, error } = await supabase.from("household_invites")
    .update({ accepted_user_id: user.id, accepted_at: new Date().toISOString() })
    .eq("token_hash", tokenHash).is("accepted_user_id", null)
    .gt("expires_at", new Date().toISOString())
    .select("household_id,owner_id,invite_email")
    .single();
  if (error || !invite) throw new Error("Invitation introuvable, déjà utilisée ou expirée. Vérifie aussi l'adresse e-mail du compte connecté.");
  if (invite.invite_email.toLowerCase() !== user.email.toLowerCase()) {
    throw new Error("Cette invitation a été envoyée à une autre adresse e-mail.");
  }
  const { error: memberError } = await supabase.from("household_members").insert({
    household_id: invite.household_id,
    owner_id: invite.owner_id,
    user_id: user.id,
    invite_email: user.email,
    role: "member",
    joined_at: new Date().toISOString(),
  });
  if (memberError) throw memberError;
}

export async function listSharedSubscriptions(householdId: string): Promise<SharedSubscription[]> {
  const { data, error } = await supabase.from("household_shared_subscriptions").select("*")
    .eq("household_id", householdId).order("shared_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as SharedSubscription[];
}

export async function shareSubscription(householdId: string, subscription: TrackedSubscription): Promise<void> {
  const user = await currentUser();
  const memberName = String(user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "Household member");
  const { error } = await supabase.from("household_shared_subscriptions").insert({
    household_id: householdId,
    created_by: user.id,
    member_name: memberName,
    source_subscription_id: subscription.id,
    service_name: subscription.name,
    amount: subscription.amount,
    currency: subscription.currency,
    billing_cycle: subscription.frequency === "one_time" ? "monthly" : subscription.frequency,
    next_renewal: subscription.nextRenewal ?? null,
  });
  if (error) throw error;
}

export async function deleteSharedSubscription(id: string): Promise<void> {
  const user = await currentUser();
  const { error } = await supabase.from("household_shared_subscriptions").delete().eq("id", id).eq("created_by", user.id);
  if (error) throw error;
}
