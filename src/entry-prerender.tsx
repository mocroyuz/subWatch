/** Used by the build only (scripts/prerender.mjs): draws a page of the site as plain HTML, as a visitor who is not signed in sees it. */
import { StrictMode } from 'react'
import { prerender } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import { AppRoutes, preloadPage } from './App'
import { helpArticles } from './data/helpArticles'
import { collected, headTags } from './seo/seo'
import { postPath, posts } from './blog/posts'
import { GUIDE_PATHS, SITE_URL, languageOfPath } from './seo/site'

export { SITE_URL, headTags, languageOfPath, postPath, posts }

/** Pages written in full. */
export const publicPages = [
  '/', '/en', ...GUIDE_PATHS, '/blog', ...posts.map(postPath), '/features', '/about', '/help', ...helpArticles.map(({ id }) => `/help/${id}`),
  '/terms', '/privacy', '/legal-notice', '/sales-terms', '/cancel-subscription', '/withdraw',
]

/** Pages behind a sign-in, or of no use in a search result: the file only starts the app, and says not to index it. */
export const privatePages = [
  '/login', '/signup', '/forgot-password', '/reset-password', '/pricing', '/pricing/customize', '/settings', '/setting', '/support',
  '/app', ...['settings', 'subscriptions', 'calendar', 'help', 'price-tracker', 'price-history', 'price-radar', 'alternatives', 'savings', 'analytics', 'import', 'bills', 'family',
    'notifications', 'cancellation-assistant', 'cancellation-check', 'usage', 'rotation', 'split', 'savings-report', ...helpArticles.map(({ id }) => `help/${id}`)].map((page) => `/app/${page}`),
]

/** In the sitemap: the pages worth finding from a search. Legal texts can be indexed, but are left out. */
export const inSitemap = (path: string) => !['/terms', '/privacy', '/legal-notice', '/sales-terms', '/cancel-subscription', '/withdraw'].includes(path)

export async function renderPage(path: string) {
  await preloadPage(path)
  collected.page = undefined
  const { prelude } = await prerender(<StrictMode><StaticRouter location={path}><AppRoutes /></StaticRouter></StrictMode>, {
    // Everything in reading order: without this, long parts are moved to the end and put back by a script.
    progressiveChunkSize: Number.POSITIVE_INFINITY,
    onError(error) { throw error },
  })
  const html = await new Response(prelude).text()
  if (!collected.page) throw new Error(`${path} gives no title: call useSeo in the page.`)
  return { html, page: collected.page }
}
