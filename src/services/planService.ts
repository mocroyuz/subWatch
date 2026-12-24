import type { CustomFeatureKey } from "../data/customPlan";
import type { PlanKey } from "../lib/access";
import { BILLING_FUNCTION, BILLING_TABLE } from "../lib/pro";
import { supabase } from "../lib/supabase";

export interface PlanDetails {
  plan: PlanKey;
  status: string;
  cancelAtPeriodEnd: boolean;
  startedAt: string | null;
  periodEnd: string | null;
  /** null when Stripe could not be asked and the price is not known. */
  amountCents: number | null;
  customFeatureKeys: CustomFeatureKey[];
  /** Other subscriptions still renewing on the same account, after paying twice. */
  duplicates: number;
}

type PlanRequest = { action: "details" | "cancel" | "resume" } | { action: "change_plan"; planKey: PlanKey; customFeatureKeys: CustomFeatureKey[] };

/** The function deployed on the server is older than this page. */
export class PlanActionUnavailableError extends Error {}

/** Runs an action on the user's own plan and returns the plan as Stripe has it afterwards, or null without one. */
export async function requestPlan(request: PlanRequest): Promise<PlanDetails | null> {
  const { data, error } = await supabase.functions.invoke(BILLING_FUNCTION, { body: request });
  if (error) {
    const context = (error as { context?: unknown }).context;
    const payload = context instanceof Response ? await context.clone().json().catch(() => null) as { error?: string } | null : null;
    if (payload?.error === "Unknown billing action.") throw new PlanActionUnavailableError();
    throw new Error(payload?.error ?? error.message);
  }
  return data?.plan ? data as PlanDetails : null;
}

/** What the database recorded, shown when Stripe cannot be reached. */
export async function readRecordedPlan(userId: string): Promise<PlanDetails | null> {
  const { data, error } = await (supabase as any).from(BILLING_TABLE).select("*")
    .eq("user_id", userId).in("status", ["active", "trialing", "past_due"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  const row = data?.[0];
  if (!row) return null;
  return {
    plan: row.plan_key,
    status: row.status,
    cancelAtPeriodEnd: row.cancel_at_period_end,
    startedAt: row.created_at,
    periodEnd: row.current_period_end,
    amountCents: null,
    customFeatureKeys: row.custom_feature_keys ?? [],
    duplicates: data.slice(1).filter((other: { cancel_at_period_end: boolean }) => !other.cancel_at_period_end).length,
  };
}
