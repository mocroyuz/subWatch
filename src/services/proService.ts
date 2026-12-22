import { supabase } from '../lib/supabase'
import type { CancellationClaim, UsageDay } from '../lib/insights'

export interface CancellationCheck extends CancellationClaim { id: string; channel: string; reference: string; notes: string }
export interface RotationRow { subscription_id: string; active_months: string[] }
export interface SplitMember { id: string; subscription_id: string; name: string; share_amount: number; paid_months: string[] }
export interface PriceSignal { service_key: string; currency: string; billing_cycle: string; old_amount: number; new_amount: number; effective_month: string }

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
export const clearUsage = async (userId: string) => unwrap(await supabase.from('service_usage').delete().eq('user_id', userId))

export const listRotation = async () => unwrap<RotationRow[]>(await supabase.from('rotation_services').select('subscription_id,active_months'))
export const saveRotation = async (row: RotationRow) =>
  unwrap(await supabase.from('rotation_services').upsert(row, { onConflict: 'user_id,subscription_id' }))

export const listSplits = async () =>
  numeric(unwrap<SplitMember[]>(await supabase.from('split_members').select('id,subscription_id,name,share_amount,paid_months').order('created_at')), 'share_amount')
export const addSplit = async (row: Pick<SplitMember, 'subscription_id' | 'name' | 'share_amount'>) =>
  unwrap(await supabase.from('split_members').insert(row))
export const setPaidMonths = async (id: string, paid_months: string[]) =>
  unwrap(await supabase.from('split_members').update({ paid_months }).eq('id', id))
export const removeSplit = async (id: string) => unwrap(await supabase.from('split_members').delete().eq('id', id))

export const getRadar = async () =>
  numeric(unwrap<PriceSignal[]>(await supabase.rpc('get_price_radar')), 'old_amount', 'new_amount')
export const reportPrice = async (row: PriceSignal) =>
  unwrap(await supabase.from('price_signals').upsert(row, { onConflict: 'user_id,service_key,currency,billing_cycle,effective_month' }))
export const withdrawReports = async (userId: string) => unwrap(await supabase.from('price_signals').delete().eq('user_id', userId))
