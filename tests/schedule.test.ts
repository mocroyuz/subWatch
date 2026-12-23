import test from 'node:test'
import assert from 'node:assert/strict'
import { addMonths, chargesBetween, duration, isBilled, iso, lifespan, parseISO } from '../src/lib/schedule.ts'
import type { TrackedSubscription } from '../src/types/index.ts'

const today = parseISO('2026-12-23')
const sub = (extra: Partial<TrackedSubscription> = {}): TrackedSubscription =>
  ({ id: '1', name: 'Netflix', amount: 10, currency: 'EUR', note: '', frequency: 'monthly', status: 'active', ...extra })
const read = (s: TrackedSubscription) => {
  const { start, end, next, period, startKnown, endKnown } = lifespan(s, today)
  const d = (x: Date | null) => x && iso(x)
  return { start: d(start), end: d(end), next: d(next), period: period && [iso(period.from), iso(period.to)], startKnown, endKnown }
}

test('open-ended subscription renews without an end', () => {
  assert.deepEqual(read(sub({ startDate: '2024-03-27', lastPaymentDate: '2026-11-27' })),
    { start: '2024-03-27', end: null, next: '2026-12-27', period: ['2026-11-27', '2026-12-27'], startKnown: true, endKnown: false })
})

test('without a start date, the earliest known date is used and flagged', () => {
  const r = read(sub({ lastPaymentDate: '2026-12-02' }))
  assert.deepEqual([r.start, r.startKnown], ['2026-12-02', false])
  assert.equal(read(sub({ nextRenewal: '2027-01-10' })).start, '2026-12-10')
  assert.equal(read(sub()).start, null)
})

test('an end date stops charges and billing', () => {
  const ending = sub({ lastPaymentDate: '2026-12-10', endDate: '2027-01-10' })
  assert.deepEqual(chargesBetween(ending, today, parseISO('2027-06-01'), today), [])
  assert.deepEqual([read(ending).next, read(ending).period], [null, ['2026-12-10', '2027-01-10']])
  assert.equal(isBilled(ending, today), true)
  assert.equal(isBilled(sub({ endDate: '2026-12-22' }), today), false)
  assert.equal(isBilled(sub({ endDate: '2026-12-23' }), today), true)
})

test('a cancelled subscription runs until the end of the paid period', () => {
  const r = read(sub({ status: 'cancelled', lastPaymentDate: '2026-12-10' }))
  assert.deepEqual([r.end, r.endKnown, r.next], ['2027-01-10', false, null])
})

test('short months and durations', () => {
  assert.equal(iso(addMonths(parseISO('2026-01-31'), 1)), '2026-02-28')
  assert.equal(duration(parseISO('2024-03-27'), today, 'fr'), '2 ans et 8 mois')
  assert.equal(duration(parseISO('2026-12-22'), today, 'en'), '1 day')
})
