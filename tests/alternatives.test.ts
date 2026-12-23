import test from 'node:test'
import assert from 'node:assert/strict'
import { bestSavings, suggestAlternatives, type ComparableSubscription } from '../src/lib/alternatives.ts'

const sub = (name: string, amount: number, extra: Partial<ComparableSubscription> = {}): ComparableSubscription =>
  ({ id: name, name, amount, currency: 'EUR', frequency: 'monthly', status: 'active', ...extra })
const names = (...subs: ComparableSubscription[]) => suggestAlternatives(subs, 'en').map((r) => [r.sub.name, r.offers.map((o) => o.name)])

test('suggests only offers that are cheaper than what is paid', () => {
  const [netflix] = suggestAlternatives([sub('Netflix', 14.99)], 'fr')
  assert.deepEqual(netflix!.offers.map((o) => [o.name, o.monthlySaving, o.yearlySaving]), [
    ['Disney+ avec pub', 8, 96], ['HBO Max Basic', 8, 96], ['Netflix avec pub', 7, 84],
  ])
  assert.deepEqual(names(sub('Audible', 5.99)), [])
  assert.deepEqual(names(sub('Spotify', 11.12)), [], 'a few cents are not worth a switch')
})

test('billing cycles, gyms billed every four weeks', () => {
  assert.equal(suggestAlternatives([sub('Notion', 96, { frequency: 'yearly' })])[0]!.offers[0]!.yearlySaving, 96)
  assert.equal(suggestAlternatives([sub('Fitness Park', 30)])[0]!.offers[0]!.monthlySaving, 2.93)
})

test('family plans are not compared with solo plans', () => {
  assert.deepEqual(names(sub('Spotify', 21.24)), [['Spotify', ['YouTube Music Family']]])
  assert.deepEqual(names(sub('Spotify Duo', 17.2)), [['Spotify Duo', ['YouTube Music for two', 'Deezer Duo']]])
})

test('skips owned services, inactive plans, other currencies and unknown names', () => {
  assert.deepEqual(names(sub('Netflix', 14.99), sub('Disney+', 6.99)), [['Netflix', ['HBO Max Basic', 'Netflix with ads']]])
  assert.deepEqual(names(sub('Netflix', 14.99, { status: 'paused' }), sub('Netflix', 14.99, { currency: 'USD' }), sub('Ma salle', 50)), [])
  assert.deepEqual(names(sub('YouTube Music', 10.99)), [])
})

test('savings count one option per subscription, automatic or added by hand', () => {
  const saved = (provider_name: string, estimated_amount: number, currency = 'EUR') =>
    ({ subscription_id: 'Netflix', provider_name, estimated_amount, currency, billing_cycle: 'monthly' as const, source_url: null, website_url: null })
  const total = (...args: Parameters<typeof bestSavings>) => bestSavings(...args).map((r) => [r.provider, r.saving])
  assert.deepEqual(total([sub('Netflix', 14.99)], []), [['Disney+ with ads', 8]])
  assert.deepEqual(total([sub('Netflix', 14.99)], [saved('Mine', 2), saved('Dollars', 1, 'USD')]), [['Mine', 12.99]])
  assert.deepEqual(total([sub('Netflix', 14.99, { status: 'cancelled' })], [saved('Mine', 2)]), [])
})
