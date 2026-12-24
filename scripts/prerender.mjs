/**
 * Second half of the build. Writes the public pages as plain HTML, so that a robot that does not run JavaScript reads them,
 * one small file for each private page that tells robots to stay out, then robots.txt and sitemap.xml.
 */
import { access, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

process.env.NODE_ENV = 'production'

const dist = 'dist', server = join('node_modules', '.prerender')
const { SITE_URL, headTags, inSitemap, languageOfPath, postPath, posts, privatePages, publicPages, renderPage } = await import(pathToFileURL(join(server, 'entry-prerender.js')).href)
const template = await readFile(join(dist, 'index.html'), 'utf8')
const manifest = JSON.parse(await readFile(join(dist, '.vite', 'manifest.json'), 'utf8'))
for (const mark of ['<!--page-head-->', '<!--page-body-->', '<title>Banana Sub</title>', '<html lang="fr"']) if (!template.includes(mark)) throw new Error(`index.html has lost ${mark}`)

const escape = (value) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const tagText = ({ tag, attrs, text }) => {
  const list = Object.entries(attrs).map(([name, value]) => ` ${name}="${escape(value)}"`).join('')
  return tag === 'script' ? `<script${list} data-seo>${text}</script>` : `<${tag}${list} data-seo />`
}

/** The files of a page, asked for at once instead of one after the other. */
const PAGE_SOURCE = {
  '/': 'LandingPage', '/en': 'LandingPage', '/subscription-tracker': 'guides/TrackerPage', '/manage-subscriptions': 'guides/ManagePage',
  '/best-subscription-trackers': 'guides/ComparisonPage', '/alternatives': 'guides/AlternativesGuidePage', '/features': 'FeaturesPage', '/about': 'info/InfoPage',
}
function preloads(path) {
  const isBlog = path.startsWith('/blog')
  const entry = manifest[path.startsWith('/blog/') ? `src/blog/articles/${path.slice(6)}.tsx` : `src/pages/${path.startsWith('/help') ? 'help/HelpPage' : path === '/blog' ? 'blog/BlogPage' : PAGE_SOURCE[path]}.tsx`]
  if (!entry) return { styles: '', links: '' }
  const main = new Set([Object.values(manifest).find((chunk) => chunk.isEntry).file]), files = new Set(), styles = new Set(entry.css ?? [])
  const visit = (chunk) => { if (!chunk || main.has(chunk.file) || files.has(chunk.file)) return; files.add(chunk.file); chunk.css?.forEach((css) => styles.add(css)); chunk.imports?.forEach((key) => visit(manifest[key])) }
  visit(entry)
  const typeface = isBlog || path in PAGE_SOURCE && !['/features', '/about'].includes(path) ? 'wix-madefor-display-latin-wght' : 'inter-latin-wght'
  const font = fonts.find((name) => name.startsWith(typeface))
  return { styles: [...styles].map((file) => `<link rel="stylesheet" crossorigin href="/${file}" />`).join(''), links: [
    font && `<link rel="preload" as="font" type="font/woff2" href="/assets/${font}" crossorigin />`,
    ...[...files].map((file) => `<link rel="modulepreload" crossorigin href="/${file}" />`),
  ].filter(Boolean).join('\n    ') }
}
const fonts = (await readdir(join(dist, 'assets'))).filter((name) => name.endsWith('.woff2'))

const put = async (file, text) => { await mkdir(dirname(join(dist, file)), { recursive: true }); await writeFile(join(dist, file), text) }
/** `/about` is served from `about/index.html` by some hosts and from `about.html` by others. */
const putPage = async (path, text) => {
  if (path === '/') return put('index.html', text)
  await put(`${path.slice(1)}/index.html`, text)
  await put(`${path.slice(1)}.html`, text)
}
const fill = (html, { path, title, language = 'fr', head, body, only, styles = '' }) => html
  .replace('<html lang="fr"', () => `<html lang="${language}"${path ? ` data-page="${path}"` : ''}${only ? ' data-one-language' : ''}`)
  .replace('<title>Banana Sub</title>', () => `<title>${escape(title)}</title>`)
  .replace('<!--page-head-->', () => head)
  .replace('<!--page-body-->', () => body)
  // After the style of the whole site, as in the browser. There from the first paint: the plain page never shows without its style.
  .replace('</head>', () => `${styles}</head>`)

const sitemap = []
for (const path of publicPages) {
  const { html, page } = await renderPage(path)
  // The scripts are not needed, and index.html already asks for the picture that matters first.
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<link rel="preload"[^>]*>/g, '')
  if (!/<h1[\s>]/.test(text)) throw new Error(`${path} has no h1`)
  if (page.path !== path) throw new Error(`${path} says it is ${page.path}`)
  const only = languageOfPath(path) !== undefined
  const { styles, links } = preloads(path)
  await putPage(path, fill(template, { path, title: page.title, language: page.language, only, styles, body: text, head: [...headTags(page).map(tagText), links].filter(Boolean).join('\n    ') }))
  if (inSitemap(path) && !page.noindex) sitemap.push(page)
}

const shell = fill(template, { title: 'Banana Sub', body: '', head: tagText({ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' } }) })
for (const path of privatePages) await putPage(path, shell)
await put('404.html', shell)

const address = (path) => `${SITE_URL}${path}`
await put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemap.map((page) => `  <url>
    <loc>${address(page.path)}</loc>${page.updated ? `\n    <lastmod>${page.updated}</lastmod>` : ''}${Object.entries(page.alternates ?? {}).map(([language, path]) => `\n    <xhtml:link rel="alternate" hreflang="${language}" href="${address(path)}" />`).join('')}
  </url>`).join('\n')}
</urlset>
`)

const xml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
await put('blog/rss.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Blog Banana Sub</title>
  <link>${address('/blog')}</link>
  <description>Résilier un abonnement, comprendre un prélèvement et payer moins cher.</description>
  <language>fr</language>
  <atom:link href="${address('/blog/rss.xml')}" rel="self" type="application/rss+xml" />
${posts.map((post) => `  <item>
    <title>${xml(post.heading)}</title>
    <link>${address(postPath(post))}</link>
    <guid>${address(postPath(post))}</guid>
    <pubDate>${new Date(post.published).toUTCString()}</pubDate>
    <category>${xml(post.category)}</category>
    <description>${xml(post.description)}</description>
  </item>`).join('\n')}
</channel>
</rss>
`)
for (const post of posts) if (post.card) await access(join(dist, 'blog', 'cards', `${post.slug}.jpg`))

const rules = `Allow: /
Disallow: /app$
Disallow: /app/
Disallow: /app.html
Disallow: /settings
Disallow: /setting$
Disallow: /pricing`
await put('robots.txt', `# Search engines, and the assistants that answer with links to the pages they read.
User-agent: Googlebot
User-agent: Bingbot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: Applebot
User-agent: DuckDuckBot
${rules}

User-agent: *
${rules}

Sitemap: ${SITE_URL}/sitemap.xml
`)

await rm(join(dist, '.vite'), { recursive: true })
console.log(`${publicPages.length} public pages, ${privatePages.length} private ones, ${sitemap.length} addresses in the sitemap of ${SITE_URL}`)
process.exit(0)
