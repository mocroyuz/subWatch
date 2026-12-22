import { supabase } from '../lib/supabase'
import { isNotActivated } from '../lib/pro'

/** Every table holding a user's own data, with the column that identifies the user. */
const EXPORTED: [table: string, column: string][] = [
  ['profiles', 'id'], ['subscriptions', 'user_id'], ['price_history', 'user_id'], ['alternative_suggestions', 'user_id'],
  ['alerts', 'user_id'], ['cancellation_guide_reports', 'user_id'], ['imported_transactions', 'user_id'], ['bills', 'user_id'],
  ['households', 'owner_id'], ['household_invites', 'owner_id'], ['household_members', 'user_id'],
  ['household_shared_subscriptions', 'created_by'], ['legal_acceptances', 'user_id'], ['plan_requests', 'user_id'],
  ['cancellation_checks', 'user_id'], ['service_usage', 'user_id'], ['rotation_services', 'user_id'],
  ['split_members', 'user_id'], ['price_signals', 'user_id'],
]

async function currentUser() {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('You must be signed in.')
  return data.user
}

async function readAll(table: string, column: string, userId: string) {
  const rows: unknown[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select('*').eq(column, userId).range(from, from + 999)
    // A table that does not exist yet holds no data. Any other failure must not yield a partial export.
    if (error) {
      if (isNotActivated(error)) return rows
      throw error
    }
    rows.push(...data)
    if (data.length < 1000) return rows
  }
}

export async function exportMyData() {
  const user = await currentUser()
  const tables: Record<string, unknown[]> = {}
  for (const [table, column] of EXPORTED) tables[table] = await readAll(table, column, user.id)
  return {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email, created_at: user.created_at, profile: user.user_metadata },
    ...tables,
  }
}

export async function deleteMyAccount() {
  const user = await currentUser()
  // Supabase Auth refuses to delete a user who still owns Storage objects.
  // Remove the user's private avatar while their authenticated session is still valid.
  const { error: avatarError } = await supabase.storage.from('avatars').remove([`${user.id}/profile`])
  if (avatarError) throw avatarError

  const { error } = await supabase.rpc('delete_my_account')
  if (error) throw error
  await supabase.auth.signOut({ scope: 'local' })
}
