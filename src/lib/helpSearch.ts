import type { HelpArticle } from '../data/helpArticles'

const EMPTY = new Set(('a an and are can do does for from how i in is it my of on or the to what when where why with you your not cannot get '
  + 'au aux avec ce ces comment dans de des du elle en est et il j je l la le les ma mes mon n ne on ou par pas pour pourquoi qu que quand qui sa se ses si son sur un une vos votre vous y ai suis peux puis veux faire fais').split(' '))

const words = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9+]+/).filter(Boolean)

/** “résilier” also finds “résiliation”: long words are compared on their beginning. */
const stem = (word: string) => (word.length > 5 ? word.slice(0, Math.max(5, word.length - 3)) : word)

/** Articles that answer a question typed in plain words, best first. */
export function searchHelp(articles: HelpArticle[], query: string, language: 'en' | 'fr'): HelpArticle[] {
  const typed = words(query)
  const useful = typed.filter((word) => !EMPTY.has(word))
  const stems = (useful.length ? useful : typed).map(stem)
  if (!stems.length) return []
  const at = language === 'fr' ? 1 : 0

  return articles
    .map((article) => {
      const fields: [number, string[]][] = [
        [6, words(article.title[at])],
        [4, words(article.keywords)],
        [3, words(article.summary[at])],
        [1, words([...(article.steps ?? []), ...(article.details ?? []), article.warning ?? ['', '']].map((text) => text[at]).join(' '))],
      ]
      const scores = stems.map((part) => Math.max(0, ...fields.map(([weight, list]) => (list.some((word) => word.startsWith(part)) ? weight : 0))))
      return { article, found: scores.filter(Boolean).length, score: scores.reduce((total, value) => total + value, 0) }
    })
    // Most of the words must match, so an unrelated question finds nothing rather than anything.
    .filter(({ found }) => found >= Math.ceil(stems.length / 2))
    .sort((a, b) => b.found - a.found || b.score - a.score)
    .slice(0, 8)
    .map(({ article }) => article)
}
