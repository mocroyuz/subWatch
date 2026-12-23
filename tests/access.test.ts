import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ALL_FEATURES, canOpen, openDuringTour, parseAccess, type Feature } from '../src/lib/access.ts'

test('each plan only opens its own pages', () => {
  const pro = { plan: 'pro' as const, features: ALL_FEATURES.filter((f) => f !== 'shared_household_workspace') }
  assert.equal(canOpen(pro, '/app/savings'), true)
  assert.equal(canOpen(pro, '/app/family/'), false)
  const custom = { plan: 'custom' as const, features: ['spending_analytics'] as Feature[] }
  assert.deepEqual(['/app', '/app/analytics', '/app/import', '/app/usage', '/app/family'].map((p) => canOpen(custom, p)), [true, true, true, false, false])
})

test('anything but a known plan means no access', () => {
  assert.equal(parseAccess(null), null)
  assert.equal(parseAccess({ plan: 'free', features: [...ALL_FEATURES] }), null)
  assert.deepEqual(parseAccess({ plan: 'custom', features: ['spending_analytics', 'admin'] }), { plan: 'custom', features: ['spending_analytics'] })
})

test('without a plan, only the tour pages are open, until the tour is over', () => {
  assert.equal(openDuringTour('/app/calendar', false), true)
  assert.equal(openDuringTour('/app/bills', false), false)
  assert.equal(openDuringTour('/app', true), false)
})

test('the database knows the same features', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261223160000_paywall_and_plan_access.sql', import.meta.url), 'utf8')
  const premium = sql.match(/when 'premium' then array\[([^\]]+)\]/)![1]!.replaceAll("'", '').split(',')
  assert.deepEqual(premium, [...ALL_FEATURES])
})
