/**
 * Cheaper offers suggested automatically for the subscriptions the user already has.
 * Public prices in France, tax included, collected by hand: update the list and PRICES_CHECKED_ON together.
 * No browser or Supabase access, so it can be unit tested.
 */
export const PRICES_CHECKED_ON = '2026-12-23'

/** Below this monthly difference, switching is not worth suggesting. */
const MIN_MONTHLY_SAVING = 0.5
const MAX_PER_SUBSCRIPTION = 3
const PER_MONTH = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, one_time: 0 } as const

type Text = { en: string; fr: string }

interface Offer {
  service: ServiceId
  name: Text | string
  price: number
  /** Gyms bill every four weeks: 13 payments a year. */
  per: 'month' | 'year' | 'four_weeks'
  /** What changes compared with a full-price plan. Always shown. */
  note: Text
  url: string
  /** Only for current plans in this monthly price range, so a family plan is not compared with a solo one. */
  above?: number
  upTo?: number
}

/** First match wins: "YouTube Music" has to be tested before "YouTube". */
const SERVICES = {
  netflix: /\bnetflix\b/,
  disney: /\bdisney\b/,
  hbomax: /\bhbo\b/,
  prime: /\b(amazon prime|prime video)\b/,
  crunchyroll: /\bcrunchyroll\b/,
  adn: /\b(adn|animation digital network)\b/,
  spotify: /\bspotify\b/,
  deezer: /\bdeezer\b/,
  applemusic: /\bapple music\b/,
  youtubemusic: /\byou ?tube music\b/,
  youtube: /\byou ?tube\b/,
  chatgpt: /\bchat ?gpt\b/,
  claude: /\bclaude\b/,
  gemini: /\b(gemini|google ai)\b/,
  mistral: /\b(mistral|le chat|vibe)\b/,
  icloud: /\bicloud\b/,
  googleone: /\bgoogle one\b/,
  dropbox: /\bdropbox\b/,
  pcloud: /\bpcloud\b/,
  adobe: /\b(adobe|creative cloud)\b/,
  canva: /\bcanva\b/,
  affinity: /\baffinity\b/,
  xbox: /\b(xbox|game pass)\b/,
  playstation: /\b(playstation|ps plus)\b/,
  notion: /\bnotion\b/,
  obsidian: /\bobsidian\b/,
  audible: /\baudible\b/,
  storytel: /\bstorytel\b/,
  basicfit: /\bbasic ?fit\b/,
  fitnesspark: /\bfitness ?park\b/,
  keepcool: /\bkeep ?cool\b/,
} as const
type ServiceId = keyof typeof SERVICES

const ADS: Text = { en: 'With ads, 2 screens', fr: 'Avec publicité, 2 écrans' }
const YEARLY: Text = { en: 'Same plan, paid once a year', fr: 'Même formule, payée en une fois à l’année' }

const netflixAds: Offer = { service: 'netflix', name: { en: 'Netflix with ads', fr: 'Netflix avec pub' }, price: 7.99, per: 'month', note: ADS, url: 'https://www.netflix.com/fr/' }
const disneyAds: Offer = { service: 'disney', name: { en: 'Disney+ with ads', fr: 'Disney+ avec pub' }, price: 6.99, per: 'month', note: ADS, url: 'https://www.disneyplus.com/fr-fr' }
const hboAds: Offer = { service: 'hbomax', name: 'HBO Max Basic', price: 6.99, per: 'month', note: ADS, url: 'https://www.hbomax.com/fr/fr' }
const ytMusic: Offer = { service: 'youtubemusic', name: 'YouTube Music Premium', price: 10.99, per: 'month', note: { en: 'Solo plan', fr: 'Formule solo' }, url: 'https://music.youtube.com/', upTo: 14 }
const ytMusicDuo: Offer = { ...ytMusic, name: { en: 'YouTube Music for two', fr: 'YouTube Music pour deux' }, price: 14.99, note: { en: '2 accounts', fr: '2 comptes' }, above: 14, upTo: 19 }
const ytMusicFamily: Offer = { ...ytMusic, name: { en: 'YouTube Music Family', fr: 'YouTube Music Famille' }, price: 17.99, note: { en: 'Up to 5 accounts', fr: 'Jusqu’à 5 comptes' }, above: 19, upTo: undefined }
const deezerDuo: Offer = { service: 'deezer', name: 'Deezer Duo', price: 15.99, per: 'month', note: { en: '2 accounts', fr: '2 comptes' }, url: 'https://www.deezer.com/fr/', above: 14, upTo: 19 }
const googleAiPlus: Offer = { service: 'gemini', name: 'Google AI Plus', price: 4.99, per: 'month', note: { en: 'Lower usage limits, 400 GB included', fr: 'Limites d’usage plus basses, 400 Go inclus' }, url: 'https://one.google.com/' }
const chatgptGo: Offer = { service: 'chatgpt', name: 'ChatGPT Go', price: 8, per: 'month', note: { en: 'Fewer features, may show ads', fr: 'Moins de fonctions, publicité possible' }, url: 'https://chatgpt.com/' }
const mistralPro: Offer = { service: 'mistral', name: 'Mistral Vibe Pro', price: 17.99, per: 'month', note: { en: 'French assistant', fr: 'Assistant français' }, url: 'https://mistral.ai/' }
const icloud50: Offer = { service: 'icloud', name: 'iCloud+ 50 Go', price: 0.99, per: 'month', note: { en: 'If 50 GB is enough', fr: 'Si 50 Go vous suffisent' }, url: 'https://www.apple.com/fr/icloud/', upTo: 5 }
const icloud200: Offer = { ...icloud50, name: 'iCloud+ 200 Go', price: 2.99, note: { en: 'If 200 GB is enough', fr: 'Si 200 Go vous suffisent' }, upTo: undefined }
const affinity: Offer = { service: 'affinity', name: 'Affinity', price: 0, per: 'month', note: { en: 'Photo, vector and layout. No video editing', fr: 'Photo, vectoriel et mise en page. Pas de montage vidéo' }, url: 'https://www.affinity.studio/' }
const audibleStandard: Offer = { service: 'audible', name: 'Audible Standard', price: 5.99, per: 'month', note: { en: '1 book a month, not kept after cancelling', fr: '1 livre par mois, non conservé après résiliation' }, url: 'https://www.audible.fr/' }
const basicFit: Offer = { service: 'basicfit', name: 'Basic-Fit Comfort', price: 24.99, per: 'four_weeks', note: { en: '52-week commitment, plus a joining fee', fr: 'Engagement 52 semaines, frais d’inscription en plus' }, url: 'https://www.basic-fit.com/fr-fr/' }

const OFFERS: Partial<Record<ServiceId, Offer[]>> = {
  netflix: [netflixAds, disneyAds, hboAds],
  disney: [disneyAds, hboAds, netflixAds],
  hbomax: [hboAds, disneyAds, netflixAds],
  prime: [{ service: 'prime', name: { en: 'Amazon Prime, yearly', fr: 'Amazon Prime annuel' }, price: 69.9, per: 'year', note: YEARLY, url: 'https://www.amazon.fr/prime', upTo: 8 }],
  crunchyroll: [
    { service: 'crunchyroll', name: 'Crunchyroll Fan', price: 6.99, per: 'month', note: { en: '1 screen', fr: '1 écran' }, url: 'https://www.crunchyroll.com/fr/' },
    { service: 'adn', name: 'ADN Starter', price: 3.99, per: 'month', note: { en: 'Different anime catalogue', fr: 'Catalogue d’anime différent' }, url: 'https://animationdigitalnetwork.com/' },
  ],
  spotify: [ytMusic, ytMusicDuo, deezerDuo, ytMusicFamily],
  deezer: [ytMusic, ytMusicDuo, ytMusicFamily],
  applemusic: [ytMusic, ytMusicFamily],
  youtube: [
    { service: 'youtube', name: 'YouTube Premium Lite', price: 7.99, per: 'month', note: { en: 'No YouTube Music, some ads remain', fr: 'Sans YouTube Music, quelques pubs restantes' }, url: 'https://www.youtube.com/premium', upTo: 14 },
    { ...ytMusic, note: { en: 'Music only', fr: 'Musique seulement' } },
  ],
  chatgpt: [chatgptGo, googleAiPlus, mistralPro],
  claude: [
    { service: 'claude', name: { en: 'Claude Pro, yearly', fr: 'Claude Pro annuel' }, price: 216, per: 'year', note: YEARLY, url: 'https://claude.com/pricing', upTo: 25 },
    chatgptGo, googleAiPlus, mistralPro,
  ],
  gemini: [googleAiPlus, chatgptGo, mistralPro],
  icloud: [icloud200, icloud50],
  googleone: [icloud200, icloud50],
  dropbox: [
    { service: 'pcloud', name: 'pCloud 2 To', price: 9.99, per: 'month', note: { en: 'Same storage, 2 TB', fr: 'Même espace, 2 To' }, url: 'https://www.pcloud.com/fr/', upTo: 14 },
    { ...icloud200, name: 'iCloud+ 2 To', price: 9.99, note: { en: 'Best with Apple devices', fr: 'Surtout pour les appareils Apple' }, upTo: 14 },
  ],
  adobe: [affinity, { service: 'canva', name: { en: 'Canva Pro, yearly', fr: 'Canva Pro annuel' }, price: 110, per: 'year', note: { en: 'Simpler, template-based', fr: 'Plus simple, à base de modèles' }, url: 'https://www.canva.com/' }],
  canva: [
    { service: 'canva', name: { en: 'Canva Free', fr: 'Canva gratuit' }, price: 0, per: 'month', note: { en: 'Fewer templates, 5 GB', fr: 'Moins de modèles, 5 Go' }, url: 'https://www.canva.com/' },
    { service: 'canva', name: { en: 'Canva Pro, yearly', fr: 'Canva Pro annuel' }, price: 110, per: 'year', note: YEARLY, url: 'https://www.canva.com/', upTo: 14 },
  ],
  xbox: [
    { service: 'xbox', name: 'Game Pass Premium', price: 12.99, per: 'month', note: { en: 'No day-one releases', fr: 'Sans les sorties au jour J' }, url: 'https://www.xbox.com/fr-FR/xbox-game-pass' },
    { service: 'xbox', name: 'Game Pass Essential', price: 8.99, per: 'month', note: { en: 'Online play, about 50 games', fr: 'Jeu en ligne, environ 50 jeux' }, url: 'https://www.xbox.com/fr-FR/xbox-game-pass' },
  ],
  playstation: [
    { service: 'playstation', name: { en: 'PS Plus Premium, yearly', fr: 'PS Plus Premium annuel' }, price: 151.99, per: 'year', note: YEARLY, url: 'https://www.playstation.com/fr-fr/ps-plus/', above: 17 },
    { service: 'playstation', name: { en: 'PS Plus Extra, yearly', fr: 'PS Plus Extra annuel' }, price: 125.99, per: 'year', note: YEARLY, url: 'https://www.playstation.com/fr-fr/ps-plus/', above: 12, upTo: 17 },
    { service: 'playstation', name: { en: 'PS Plus Essential, yearly', fr: 'PS Plus Essential annuel' }, price: 71.99, per: 'year', note: { en: 'Online play and monthly games, paid once a year', fr: 'Jeu en ligne et jeux du mois, payé en une fois à l’année' }, url: 'https://www.playstation.com/fr-fr/ps-plus/' },
  ],
  notion: [
    { service: 'notion', name: { en: 'Notion Free', fr: 'Notion gratuit' }, price: 0, per: 'month', note: { en: 'Enough for personal use', fr: 'Suffisant pour un usage personnel' }, url: 'https://www.notion.com/' },
    { service: 'obsidian', name: 'Obsidian', price: 0, per: 'month', note: { en: 'Notes stored on your device, sync costs extra', fr: 'Notes sur votre appareil, synchronisation en option' }, url: 'https://obsidian.md/' },
  ],
  audible: [audibleStandard],
  storytel: [
    { service: 'storytel', name: { en: 'Storytel 15 hours', fr: 'Storytel 15 heures' }, price: 9.99, per: 'month', note: { en: '15 hours of listening a month', fr: '15 heures d’écoute par mois' }, url: 'https://www.storytel.com/fr' },
    audibleStandard,
  ],
  fitnesspark: [basicFit],
  keepcool: [basicFit],
  basicfit: [basicFit],
}

export interface ComparableSubscription {
  id: string
  name: string
  amount: number
  currency: string
  frequency: keyof typeof PER_MONTH
  status: string
}

export interface AutomaticAlternative {
  name: string
  note: string
  url: string
  price: number
  per: Offer['per']
  monthlySaving: number
  yearlySaving: number
}

const round = (value: number) => Math.round(value * 100) / 100
const offerMonthly = (offer: Offer) => offer.price * { month: 1, year: 1 / 12, four_weeks: 13 / 12 }[offer.per]

function serviceOf(name: string): ServiceId | null {
  const clean = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  return (Object.keys(SERVICES) as ServiceId[]).find((id) => SERVICES[id].test(clean)) ?? null
}

/** Best offers first. Subscriptions without a cheaper offer are left out. */
export function suggestAlternatives<T extends ComparableSubscription>(subscriptions: T[], language: 'en' | 'fr' = 'en') {
  const active = subscriptions.filter((sub) => sub.status === 'active' || sub.status === 'trial')
  const owned = new Set(active.map((sub) => serviceOf(sub.name)))
  const read = (text: Text | string) => (typeof text === 'string' ? text : text[language])

  return active
    .flatMap((sub) => {
      const service = serviceOf(sub.name)
      const monthly = sub.amount * PER_MONTH[sub.frequency]
      // Prices are in euros, so other currencies cannot be compared honestly.
      if (!service || sub.currency !== 'EUR' || monthly <= 0) return []
      const offers: AutomaticAlternative[] = (OFFERS[service] ?? [])
        // A service the user already pays for is not a replacement.
        .filter((offer) => offer.service === service || !owned.has(offer.service))
        .filter((offer) => monthly > (offer.above ?? 0) && monthly <= (offer.upTo ?? Infinity))
        .map((offer) => ({ offer, saving: monthly - offerMonthly(offer) }))
        .filter(({ saving }) => saving >= MIN_MONTHLY_SAVING)
        .sort((a, b) => b.saving - a.saving)
        .slice(0, MAX_PER_SUBSCRIPTION)
        .map(({ offer, saving }) => ({
          name: read(offer.name), note: read(offer.note), url: offer.url, price: offer.price, per: offer.per,
          monthlySaving: round(saving), yearlySaving: round(saving * 12),
        }))
      return offers.length ? [{ sub, offers }] : []
    })
    .sort((a, b) => b.offers[0]!.monthlySaving - a.offers[0]!.monthlySaving)
}

export interface SavedAlternative {
  subscription_id: string
  provider_name: string
  estimated_amount: number | null
  currency: string
  billing_cycle: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
  source_url: string | null
  website_url: string | null
}

/**
 * One line per subscription: its cheapest option, automatic or added by the user.
 * Counting a single option avoids adding up several replacements of the same subscription.
 */
export function bestSavings<T extends ComparableSubscription>(subscriptions: T[], saved: SavedAlternative[], language: 'en' | 'fr' = 'en') {
  const automatic = new Map(suggestAlternatives(subscriptions, language).map((r) => [r.sub.id, r.offers[0]!]))
  return subscriptions
    .filter((sub) => sub.status === 'active' || sub.status === 'trial')
    .flatMap((sub) => {
      const currentMonthly = sub.amount * PER_MONTH[sub.frequency]
      const offer = automatic.get(sub.id)
      const options = saved
        .filter((item) => item.subscription_id === sub.id && item.currency === sub.currency && item.estimated_amount !== null)
        .map((item) => ({
          provider: item.provider_name, note: '', url: item.source_url ?? item.website_url, addedByUser: true,
          saving: round(currentMonthly - item.estimated_amount! * PER_MONTH[item.billing_cycle]),
        }))
      if (offer) options.push({ provider: offer.name, note: offer.note, url: offer.url, addedByUser: false, saving: offer.monthlySaving })
      const best = options.filter((o) => o.saving > 0).sort((x, y) => y.saving - x.saving)[0]
      return best ? [{ ...best, id: sub.id, subscription: sub.name, currency: sub.currency, currentMonthly: round(currentMonthly) }] : []
    })
    .sort((x, y) => y.saving - x.saving)
}
