/** The public address of the site. Set VITE_SITE_URL when a domain of its own is connected: canonicals, sitemap and sharing cards follow. */
export const SITE_URL = (import.meta.env.VITE_SITE_URL?.trim() || 'https://subwatch.onrender.com').replace(/\/+$/, '')
export const BRAND = 'Banana Sub'

/** `/help/` and `/help` are one page. */
export const cleanPath = (pathname: string) => pathname.replace(/\/+$/, '') || '/'

/** Written in French only, like the blog. */
export const GUIDE_PATHS = ['/subscription-tracker', '/manage-subscriptions', '/best-subscription-trackers', '/alternatives'] as const

const PUBLIC = /^\/(en|features|about|help(\/[\w-]+)?|terms|privacy|legal-notice|sales-terms|cancel-subscription|withdraw|subscription-tracker|manage-subscriptions|best-subscription-trackers|alternatives|blog(\/[\w-]+)?)?$/
/** Pages that a search engine can read. Each address has one language, the same for every visitor on arrival. */
export const isPublicPath = (pathname: string) => PUBLIC.test(cleanPath(pathname))

/** The language that an address imposes, whatever was chosen before. */
export function languageOfPath(pathname: string): 'en' | 'fr' | undefined {
  const path = cleanPath(pathname)
  if (path === '/en') return 'en'
  if (path === '/blog' || path.startsWith('/blog/')) return 'fr'
  return (GUIDE_PATHS as readonly string[]).includes(path) ? 'fr' : undefined
}
