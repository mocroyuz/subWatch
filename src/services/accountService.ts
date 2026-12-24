import { BILLING_FUNCTION, isNotActivated } from "../lib/pro";
import { supabase } from "../lib/supabase";

/** Every table holding data of the account, with the column that names its owner. */
const TABLES: [table: string, owner: string][] = [
  ["profiles", "id"], ["subscriptions", "user_id"], ["price_history", "user_id"], ["alerts", "user_id"],
  ["alternative_suggestions", "user_id"], ["imported_transactions", "user_id"], ["bills", "user_id"],
  ["price_signals", "user_id"], ["cancellation_checks", "user_id"], ["cancellation_guide_reports", "user_id"],
  ["service_usage", "user_id"], ["rotation_services", "user_id"], ["split_members", "user_id"],
  ["households", "owner_id"], ["household_members", "user_id"], ["household_invites", "owner_id"],
  ["household_shared_subscriptions", "created_by"], ["billing_test_subscriptions", "user_id"], ["billing_subscriptions", "user_id"],
  ["legal_acceptances", "user_id"], ["plan_requests", "user_id"],
];
const PAGE = 1000;

async function readAll(table: string, owner: string, userId: string) {
  const rows: unknown[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await (supabase as any).from(table).select("*").eq(owner, userId).range(from, from + PAGE - 1);
    if (error) {
      if (isNotActivated(error)) return rows;
      throw error;
    }
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

/** Everything stored about the signed-in user, as readable JSON. */
export async function exportAccountData(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  const user = data.user;
  const entries = await Promise.all(TABLES.map(async ([table, owner]) => [table, await readAll(table, owner, user.id)] as const));
  return JSON.stringify({
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email, created_at: user.created_at, details: user.user_metadata },
    ...Object.fromEntries(entries),
  }, null, 2);
}

export class DeletionUnavailableError extends Error {}

/** The server stops the paid plan first, then deletes the account and all its data. */
export async function deleteAccount(): Promise<void> {
  const { data, error } = await supabase.functions.invoke(BILLING_FUNCTION, { body: { action: "delete_account", confirmation: "confirm" } });
  if (!error && data?.deleted) return;
  const context = (error as { context?: unknown } | null)?.context;
  const payload = context instanceof Response ? await context.clone().json().catch(() => null) : data;
  // The deployed function is older than this page.
  if (payload?.error === "Unknown billing action.") throw new DeletionUnavailableError();
  throw new Error(typeof payload?.error === "string" ? payload.error : "The account could not be deleted.");
}
