import assert from 'node:assert/strict'
import test from 'node:test'
import { billerGuides, cancellationGuides, findCancellationGuide, generalGuide } from '../src/data/cancellationGuides.ts'

/** The services offered by the add form. */
const OFFERED = ['Netflix', 'Crunchyroll', 'Spotify', 'Deezer', 'YouTube Premium', 'Disney+', 'Amazon Prime', 'iCloud+', 'Google One', 'Dropbox', 'ChatGPT Plus',
  'Claude Pro', 'Gemini Advanced', 'Adobe Creative Cloud', 'Canva Pro', 'Xbox Game Pass', 'PlayStation Plus', 'Notion', 'Obsidian', 'Audible', 'Storytel', 'Fitness Park', 'Basic-Fit', 'Keepcool']

test('every service offered by the app has its own cancellation guide', () => {
  assert.deepEqual(OFFERED.map((name) => findCancellationGuide(name)?.id), ['netflix', 'crunchyroll', 'spotify', 'deezer', 'youtube', 'disney', 'prime', 'icloud', 'google-one', 'dropbox',
    'chatgpt', 'claude', 'gemini', 'adobe', 'canva', 'xbox', 'playstation', 'notion', 'obsidian', 'audible', 'storytel', 'fitness-park', 'basic-fit', 'keepcool'])
  assert.equal(findCancellationGuide('Assurance vélo'), undefined)
})

test('guides are complete in both languages and only link to https pages', () => {
  for (const guide of [...cancellationGuides, ...Object.values(billerGuides), generalGuide]) {
    for (const [en, fr] of [...guide.steps, ...(guide.warnings ?? [])]) assert.ok(en.trim() && fr.trim())
    for (const url of [guide.source, 'open' in guide ? guide.open : undefined]) if (url) assert.ok(new URL(url).protocol === 'https:', url)
  }
})
