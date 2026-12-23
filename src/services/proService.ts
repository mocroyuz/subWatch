import { supabase } from '../lib/supabase'
import type { CancellationClaim, UsageDay } from '../lib/insights'

export interface CancellationCheck extends CancellationClaim { id: string; channel: string; reference: string; notes: string }
export interface RotationRow { subscription_id: string; active_months: string[] }


function unwrap<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (error) throw error
  return data as T
}

const numeric = <T extends object>(rows: T[], ...keys: (keyof T)[]) =>
  rows.map((row) => ({ ...row, ...Object.fromEntries(keys.map((key) => [key, Number(row[key])])) }) as T)

export const listChecks = async () =>
  numeric(unwrap<CancellationCheck[]>(await supabase.from('cancellation_checks').select('*').order('requested_on', { ascending: false })), 'amount')
export const addCheck = async (row: Omit<CancellationCheck, 'id'>) => unwrap(await supabase.from('cancellation_checks').insert(row))
export const removeCheck = async (id: string) => unwrap(await supabase.from('cancellation_checks').delete().eq('id', id))

export const listUsage = async (since: string) =>
  unwrap<UsageDay[]>(await supabase.from('service_usage').select('service_name,day,visits').gte('day', since).limit(5000))
export const saveUsage = async (rows: UsageDay[]) =>
  unwrap(await supabase.from('service_usage').upsert(rows, { onConflict: 'user_id,service_name,day' }))
/** The database keeps no day with zero visits: taking back the last one removes the day. */
export const removeUsageDay = async (userId: string, service: string, day: string) =>
  unwrap(await supabase.from('service_usage').delete().eq('user_id', userId).eq('service_name', service).eq('day', day))
export const clearUsage = async (userId: string) => unwrap(await supabase.from('service_usage').delete().eq('user_id', userId))

export const listRotation = async () => unwrap<RotationRow[]>(await supabase.from('rotation_services').select('subscription_id,active_months'))
export const saveRotation = async (row: RotationRow) =>
  unwrap(await supabase.from('rotation_services').upsert(row, { onConflict: 'user_id,subscription_id' }))
