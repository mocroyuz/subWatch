import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { legal } from '../data/legal'
import { plans } from '../data/mock'
import { BRAND, SITE_URL, cleanPath } from './site'

export interface PageSeo {
  /** The address of the page. Its canonical, and what makes it known to the sitemap. */
  path: string
  title: string
  description: string
  language: 'en' | 'fr'
  /** The page stays out of search results. */
  noindex?: boolean
  /** Same page in the other language, when it has an address of its own. */
  alternates?: Record<string, string>
  /** Only when the trail is visible on the page. */
  breadcrumbs?: { name: string; path: string }[]
  /** The page presents the product: its description and, when the page lists them, its features. */
  product?: { description: string; features?: string[] }
  /** ISO date shown on the page. */
  updated?: string
  /** The page is an article of the blog. */
  article?: { headline: string; published: string; section: string }
  /** The page lists the articles. */
  blog?: { headline: string; path: string; published: string }[]
  /** Its own sharing picture, 1200 by 630. */
  image?: { src: string; alt: string }
}

export interface HeadTag { tag: 'meta' | 'link' | 'script'; attrs: Record<string, string>; text?: string }

const url = (path: string) => `${SITE_URL}${path === '/' ? '/' : path}`
const IMAGE = '/og-banana-sub.jpg'

/** What the page shows, said again for machines. Nothing here may go beyond the visible text. */
function structuredData(page: PageSeo) {
  const organization = { '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: BRAND, url: url('/'), logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png`, width: 512, height: 512 } }
  const website = { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: BRAND, url: url('/'), inLanguage: ['fr', 'en'], publisher: { '@id': organization['@id'] } }
  const app = page.product && {
    '@type': 'SoftwareApplication', '@id': `${SITE_URL}/#app`, name: BRAND, url: url('/'), applicationCategory: 'FinanceApplication', operatingSystem: 'Web',
    description: page.product.description, publisher: { '@id': organization['@id'] },
    ...(page.product.features && { featureList: page.product.features }),
    // The terms of sale say that nothing is sold while Stripe is in test mode: no offer is announced until it is live.
    ...(legal.paymentMode === 'live' && {
      offers: plans.filter((plan) => plan.id !== 'free').map((plan) => ({ '@type': 'Offer', name: plan.name, price: plan.price.toFixed(2), priceCurrency: 'EUR', category: 'subscription', url: url('/') })),
    }),
  }
  const trail = page.breadcrumbs && {
    '@type': 'BreadcrumbList', '@id': `${url(page.path)}#breadcrumb`,
    itemListElement: page.breadcrumbs.map(({ name, path }, index) => ({ '@type': 'ListItem', position: index + 1, name, item: url(path) })),
  }
  const webpage = {
    '@type': 'WebPage', '@id': `${url(page.path)}#webpage`, url: url(page.path), name: page.title, description: page.description, inLanguage: page.language,
    isPartOf: { '@id': website['@id'] },
    ...(app && { about: { '@id': app['@id'] } }), ...(trail && { breadcrumb: { '@id': trail['@id'] } }), ...(page.updated && { dateModified: page.updated }),
  }
  const article = page.article && {
    '@type': 'BlogPosting', '@id': `${url(page.path)}#article`, headline: page.article.headline, description: page.description, inLanguage: page.language, articleSection: page.article.section,
    datePublished: page.article.published, dateModified: page.updated ?? page.article.published, image: `${SITE_URL}${page.image?.src ?? IMAGE}`,
    author: { '@id': organization['@id'] }, publisher: { '@id': organization['@id'] }, mainEntityOfPage: { '@id': webpage['@id'] },
  }
  const blog = page.blog && {
    '@type': 'Blog', '@id': `${url(page.path)}#blog`, name: `Blog ${BRAND}`, url: url(page.path), inLanguage: page.language, publisher: { '@id': organization['@id'] },
    blogPost: page.blog.map(({ headline, path, published }) => ({ '@type': 'BlogPosting', headline, url: url(path), datePublished: published, author: { '@id': organization['@id'] } })),
  }
  return { '@context': 'https://schema.org', '@graph': [organization, website, webpage, app, trail, article, blog].filter(Boolean) }
}

/** Everything that goes in the head of a page, title aside. Used by the browser and by the build. */
export function headTags(page: PageSeo): HeadTag[] {
  const meta = (key: 'name' | 'property', name: string, content: string): HeadTag => ({ tag: 'meta', attrs: { [key]: name, content } })
  if (page.noindex) return [meta('name', 'robots', 'noindex, nofollow'), ...(page.description ? [meta('name', 'description', page.description)] : [])]
  return [
    meta('name', 'description', page.description),
    meta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1'),
    { tag: 'link', attrs: { rel: 'canonical', href: url(page.path) } },
    ...Object.entries(page.alternates ?? {}).map(([hreflang, path]): HeadTag => ({ tag: 'link', attrs: { rel: 'alternate', hreflang, href: url(path) } })),
    ...(page.article || page.blog ? [{ tag: 'link', attrs: { rel: 'alternate', type: 'application/rss+xml', title: `Blog ${BRAND}`, href: `${SITE_URL}/blog/rss.xml` } } as HeadTag] : []),
    meta('property', 'og:type', page.article ? 'article' : 'website'),
    ...(page.article ? [meta('property', 'article:published_time', page.article.published), meta('property', 'article:modified_time', page.updated ?? page.article.published), meta('property', 'article:section', page.article.section)] : []),
    meta('property', 'og:site_name', BRAND),
    meta('property', 'og:locale', page.language === 'fr' ? 'fr_FR' : 'en_GB'),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:url', url(page.path)),
    meta('property', 'og:image', `${SITE_URL}${page.image?.src ?? IMAGE}`),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', page.image?.alt ?? (page.language === 'fr' ? 'Banana Sub, le suivi de vos abonnements' : 'Banana Sub, your subscriptions in one place')),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', page.title),
    meta('name', 'twitter:description', page.description),
    meta('name', 'twitter:image', `${SITE_URL}${page.image?.src ?? IMAGE}`),
    { tag: 'script', attrs: { type: 'application/ld+json' }, text: JSON.stringify(structuredData(page)).replace(/</g, '\\u003c') },
  ]
}

function apply(page: PageSeo) {
  document.title = page.title
  document.head.querySelectorAll('[data-seo]').forEach((element) => element.remove())
  for (const { tag, attrs, text } of headTags(page)) {
    const element = document.createElement(tag)
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value)
    element.setAttribute('data-seo', '')
    if (text) element.textContent = text
    document.head.append(element)
  }
}

/** During the build there is no document: the page being drawn leaves its data here. */
export const collected: { page?: PageSeo } = {}

/** Gives the page its title, its description and its structured data. */
export function useSeo(page: PageSeo) {
  const { pathname } = useLocation()
  if (typeof document === 'undefined') collected.page = page
  const key = JSON.stringify(page)
  useEffect(() => { apply(JSON.parse(key) as PageSeo) }, [key, pathname])
}

/**
 * Runs before any page. A page says itself that it can be indexed (see `useSeo`); whatever says nothing,
 * the app and the sign-in pages first, stays out of search results.
 */
export function PrivateByDefault() {
  const { pathname } = useLocation()
  useEffect(() => {
    // The build has already written the head of the page that was opened.
    if (document.documentElement.dataset.page === cleanPath(pathname) && document.head.querySelector('[data-seo]')) {
      delete document.documentElement.dataset.page
      return
    }
    delete document.documentElement.dataset.page
    apply({ path: pathname, title: BRAND, description: '', language: 'fr', noindex: true })
  }, [pathname])
  return null
}
