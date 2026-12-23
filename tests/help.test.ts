import assert from 'node:assert/strict'
import test from 'node:test'
import { helpArticles, helpCategories, popularArticles } from '../src/data/helpArticles.ts'
import { searchHelp } from '../src/lib/helpSearch.ts'

const first = (query: string, language: 'en' | 'fr' = 'fr') => searchHelp(helpArticles, query, language)[0]?.id

test('a question in plain words finds its article', () => {
  assert.equal(first('comment résilier netflix ?'), 'cancel-a-service')
  assert.equal(first('j’ai payé mais je suis bloqué'), 'paid-but-blocked')
  assert.equal(first('mot de passe oublie'), 'sign-in-problem')
  assert.equal(first('supprimer mon compte'), 'export-or-delete')
  assert.equal(first('pas reçu d’alerte'), 'no-alert')
  assert.equal(first('inviter ma famille'), 'share-with-household')
  assert.equal(first('annuler mon offre'), 'change-or-cancel-plan')
  assert.equal(first('how do I get an invoice', 'en'), 'card-and-invoices')
  assert.equal(first('dark mode', 'en'), 'language-and-theme')
  assert.equal(first('zzzz'), undefined)
  assert.deepEqual(searchHelp(helpArticles, '  ', 'fr'), [])
})

test('every link between articles leads somewhere, and every text exists in both languages', () => {
  const ids = new Set(helpArticles.map((article) => article.id))
  assert.equal(ids.size, helpArticles.length)
  for (const id of popularArticles) assert.ok(ids.has(id), id)
  for (const article of helpArticles) {
    assert.ok(article.steps?.length || article.details?.length, article.id)
    for (const id of article.related) assert.ok(ids.has(id) && id !== article.id, `${article.id} -> ${id}`)
    const texts = [article.title, article.summary, ...(article.steps ?? []), ...(article.details ?? []), ...(article.warning ? [article.warning] : [])]
    for (const text of texts) assert.ok(text.length === 2 && text[0].trim() && text[1].trim(), article.id)
  }
  for (const category of helpCategories) assert.ok(helpArticles.some((article) => article.category === category.id), category.id)
})
