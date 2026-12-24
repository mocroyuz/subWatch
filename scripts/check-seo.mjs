/** Reads `dist` as a robot without JavaScript would, and fails on what would keep a page out of search results. Run after a build. */
import { access, readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

const problems = [], seen = { title: new Map(), description: new Map() }
const fail = (page, text) => problems.push(`${page}: ${text}`)
const exists = (file) => access(join('dist', file)).then(() => true, () => false)
const pick = (html, pattern) => html.match(pattern)?.[1]
const plain = (html) => html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&quot;|&amp;/g, "'").replace(/\s+/g, ' ')

const sitemap = await readFile('dist/sitemap.xml', 'utf8')
const addresses = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
const origin = new URL(addresses[0]).origin
if (new Set(addresses).size !== addresses.length) fail('sitemap.xml', 'has an address twice')
const pageOf = (path) => (path === '/' ? 'index.html' : `${path.slice(1)}/index.html`)

const isPrivate = (path) => /^\/(app|settings?|pricing|login|signup|support|forgot-password|reset-password)(\/|$)/.test(path)
const links = new Map()
for (const address of addresses) {
  const path = new URL(address).pathname, html = await readFile(join('dist', pageOf(path)), 'utf8')
  const head = html.slice(0, html.indexOf('</head>')), body = html.slice(html.indexOf('<div id="root">'))
  const title = pick(head, /<title>([^<]*)<\/title>/), description = pick(head, /name="description" content="([^"]*)"/), canonical = pick(head, /rel="canonical" href="([^"]*)"/)
  if (isPrivate(path)) fail(path, 'is private but is in the sitemap')
  if (canonical !== address) fail(path, `canonical is ${canonical}`)
  if (!title || title.length > 70) fail(path, `title is missing or long (${title?.length})`)
  if (!description || description.length > 170 || description.length < 25) fail(path, `description is missing, short or long (${description?.length})`)
  if (/noindex/.test(pick(head, /name="robots" content="([^"]*)"/) ?? 'noindex')) fail(path, 'is not indexable')
  for (const [kind, value] of [['title', title], ['description', description]]) { if (seen[kind].has(value)) fail(path, `same ${kind} as ${seen[kind].get(value)}`); seen[kind].set(value, path) }
  for (const tag of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type', 'twitter:card', 'twitter:image']) if (!head.includes(`="${tag}"`)) fail(path, `no ${tag}`)
  const levels = [...body.matchAll(/<h([1-6])[\s>]/g)].map((match) => Number(match[1]))
  if (levels.filter((level) => level === 1).length !== 1) fail(path, `${levels.filter((level) => level === 1).length} h1`)
  levels.forEach((level, index) => { if (index && level > levels[index - 1] + 1) fail(path, `h${levels[index - 1]} is followed by h${level}`) })
  for (const image of body.match(/<img[^>]*>/g) ?? []) if (!/ alt=/.test(image)) fail(path, `image without alt: ${image.slice(0, 80)}`)
  const words = plain(body).split(' ').length
  if (words < 60) fail(path, `only ${words} words without JavaScript`)
  const data = JSON.parse(pick(head, /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/) ?? 'null')
  if (!data) fail(path, 'no structured data')
  else {
    const graph = data['@graph'], ids = new Set(graph.map((node) => node['@id'])), text = plain(body)
    for (const type of ['Organization', 'WebSite', 'WebPage']) if (!graph.some((node) => node['@type'] === type)) fail(path, `no ${type}`)
    for (const [, id] of JSON.stringify(graph).matchAll(/\{"@id":"([^"]+)"\}/g)) if (!ids.has(id)) fail(path, `structured data points to nothing: ${id}`)
    for (const node of graph) {
      node.featureList?.forEach((feature) => { if (!text.includes(feature)) fail(path, `feature not visible: ${feature}`) })
      if (node['@type'] === 'BreadcrumbList') node.itemListElement.forEach(({ name }) => { if (!text.includes(name.replace(/\s+/g, ' '))) fail(path, `breadcrumb not visible: ${name}`) })
    }
  }
  for (const [, href] of body.matchAll(/<a[^>]* href="(\/[^"#?]*)/g)) links.set(href.replace(/(.)\/$/, '$1'), path)
}
for (const [href, from] of links) if (!(await exists(pageOf(href)))) fail(from, `links to ${href}, which has no file`)
for (const address of addresses) { const path = new URL(address).pathname; if (path !== '/' && path !== '/en' && !links.has(path)) fail(path, 'no page links to it') }

const files = (await readdir('dist', { recursive: true })).filter((file) => file.endsWith('.html'))
let hidden = 0
for (const file of files) {
  const path = `/${file.replace(/(\/?index)?\.html$/, '')}`
  if (!isPrivate(path) && path !== '/404') continue
  hidden++
  const html = await readFile(join('dist', file), 'utf8')
  if (!/name="robots" content="noindex/.test(html)) fail(file, 'can be indexed')
  if (/rel="canonical"/.test(html)) fail(file, 'has a canonical')
}
const robots = await readFile('dist/robots.txt', 'utf8')
if (!robots.includes(`Sitemap: ${origin}/sitemap.xml`)) fail('robots.txt', 'does not give the sitemap')
if (!/User-agent: OAI-SearchBot/.test(robots)) fail('robots.txt', 'does not name OAI-SearchBot')

console.log(`${addresses.length} addresses in the sitemap, ${hidden} files kept out of search results`)
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log('No problem found.')
