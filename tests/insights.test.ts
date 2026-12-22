import test from 'node:test'
import assert from 'node:assert/strict'
import { buildIcs, checkCancellation, costPerUse, nextMonths, parseUsagePayload, rotationSavings, savedSince, type Payment } from '../src/lib/insights.ts'

const claim = { service_name: 'Netflix', amount: 13.49, currency: 'EUR', billing_cycle: 'monthly' as const, requested_on: '2026-01-10' }
const pay = (date: string, name: string): Payment => ({ transaction_date: date, description: name, merchant_key: name.toLowerCase(), amount: 13.49, currency: 'EUR', direction: 'debit' })

test('cancellation status follows the imported statements', () => {
  assert.equal(checkCancellation(claim, []).status, 'waiting')
  assert.equal(checkCancellation(claim, [pay('2026-01-20', 'Spotify')]).status, 'waiting')
  assert.equal(checkCancellation(claim, [pay('2026-03-01', 'Spotify')]).status, 'verified')
  assert.equal(checkCancellation(claim, [pay('2026-02-05', 'NETFLIX COM 4829')]).status, 'still-charged')
  assert.equal(checkCancellation(claim, [pay('2026-01-05', 'Netflix'), pay('2026-03-01', 'Spotify')]).status, 'verified')
})

test('savings, usage, rotation', () => {
  assert.equal(savedSince(claim, '2026-04-15'), 40.47)
  assert.equal(savedSince(claim, '2026-01-01'), 0)
  const usage = [{ service_name: 'netflix', day: '2026-02-01', visits: 2 }, { service_name: 'Netflix', day: '2025-01-01', visits: 9 }]
  assert.deepEqual(costPerUse({ name: 'Netflix', amount: 14, frequency: 'monthly' }, usage, '2026-02-10'), { visits: 2, monthly: 14, perVisit: 7 })
  assert.deepEqual(nextMonths('2026-12-22', 3), ['2026-12', '2027-01', '2027-02'])
  assert.equal(rotationSavings([{ monthly: 10, activeMonths: ['2026-12'] }], ['2026-12', '2027-01']), 10)
})

test('extension payload is validated', () => {
  assert.equal(parseUsagePayload(btoa(JSON.stringify([['2026-02-01', 'Netflix', 2], ['bad', 'x', 1], ['2026-02-01', 'x', -1]]))).length, 1)
  assert.deepEqual(parseUsagePayload('%%%'), [])
  assert.match(buildIcs([{ date: '2026-02-01', title: 'Cancel, Netflix' }], '2026-01-01'), /SUMMARY:Cancel\\, Netflix/)
})
