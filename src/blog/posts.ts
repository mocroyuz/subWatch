/**
 * The articles of the blog, newest first. To add one: a line here, and a file of the same name in `articles/`.
 * The rest follows by itself: address, list, sitemap and RSS feed. `card` is optional: without it, the picture of the site is shared.
 */
export type CoverKind = 'price' | 'again' | 'unknown' | 'yearly' | 'end' | 'weeks'

export interface Post {
  /** Its address, /blog/<slug>, and the name of its file. Never change it once online. */
  slug: string
  /** For search results: 60 characters at most, the name of the site left out. */
  title: string
  description: string
  /** On the page. */
  heading: string
  category: 'Résilier' | 'Comprendre' | 'Économiser'
  /** ISO dates. `updated` moves when the facts have been checked again. */
  published: string
  updated: string
  minutes: number
  cover: CoverKind
  /** True once /blog/cards/<slug>.jpg exists, 1200 by 630. */
  card?: boolean
}

export const posts: Post[] = [
  {
    slug: 'resilier-canal-plus', category: 'Résilier', cover: 'price', published: '2026-12-24', updated: '2026-12-24', minutes: 5, card: true,
    title: 'Résilier Canal+ avant la hausse de février 2027',
    description: 'Canal+ augmente ses prix à partir du 1er février 2027. Qui est concerné, combien vous paierez, et la date limite pour résilier selon votre échéance.',
    heading: 'Résilier Canal+ avant la hausse de 2027',
  },
  {
    slug: 'resilie-mais-toujours-preleve', category: 'Résilier', cover: 'again', published: '2026-12-24', updated: '2026-12-24', minutes: 5, card: true,
    title: 'J’ai résilié mais je suis toujours prélevé : que faire ?',
    description: 'Prélevé après une résiliation ? Savoir si c’est normal, trouver la cause, réclamer avec un modèle de lettre et se faire rembourser par sa banque à temps.',
    heading: 'J’ai résilié mais je suis toujours prélevé : que faire ?',
  },
  {
    slug: 'prelevement-inconnu', category: 'Comprendre', cover: 'unknown', published: '2026-12-24', updated: '2026-12-24', minutes: 5, card: true,
    title: 'Prélèvement inconnu sur mon compte : que faire ?',
    description: 'Identifier un prélèvement que vous ne reconnaissez pas, savoir s’il s’agit d’un abonnement oublié ou d’une fraude, et vous faire rembourser à temps.',
    heading: 'Un prélèvement inconnu sur votre compte : que faire ?',
  },
  {
    slug: 'resilier-amazon-prime', category: 'Résilier', cover: 'end', published: '2026-12-24', updated: '2026-12-24', minutes: 4, card: true,
    title: 'Résilier Amazon Prime et se faire rembourser',
    description: 'Les étapes pour arrêter Amazon Prime ou un essai gratuit, les cas où Amazon rembourse, et le calcul pour savoir si l’abonnement vaut encore le coup.',
    heading: 'Résilier Amazon Prime, et être remboursé si c’est possible',
  },
  {
    slug: 'resilier-salle-de-sport-avant-la-fin', category: 'Résilier', cover: 'weeks', published: '2026-12-24', updated: '2026-12-24', minutes: 6, card: true,
    title: 'Résilier sa salle de sport avant la fin de l’engagement',
    description: 'Déménagement, santé, reconduction non signalée : les cas qui permettent de quitter une salle de sport avant la fin, l’exemple de Basic-Fit et une lettre.',
    heading: 'Quitter sa salle de sport avant la fin de l’engagement',
  },
  {
    slug: 'retrouver-abonnements-oublies', category: 'Économiser', cover: 'yearly', published: '2026-12-24', updated: '2026-12-24', minutes: 5, card: true,
    title: 'Comment retrouver tous ses abonnements oubliés',
    description: 'Une méthode en cinq recherches pour retrouver chaque abonnement oublié : relevés sur douze mois, Apple, Google, PayPal, opérateur et boîte mail.',
    heading: 'Comment retrouver tous ses abonnements oubliés',
  },
]

export const postPath = (post: Post) => `/blog/${post.slug}`
export const cardOf = (post: Post) => (post.card ? `/blog/cards/${post.slug}.jpg` : undefined)
