import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Out } from '../components/landing/Guide'
import { Reading, longDate } from '../components/landing/Reading'
import { shell } from '../components/landing/chrome'
import { useSeo } from '../seo/seo'
import { BRAND } from '../seo/site'
import { Cover } from './Cover'
import { PostCard } from './PostCard'
import { cardOf, postPath, posts } from './posts'

interface ArticleProps {
  slug: string
  /** The answer first: someone who reads nothing else must leave with it. */
  lead: ReactNode
  parts: [id: string, title: string][]
  sources: [name: string, href: string][]
  children: ReactNode
}

export function Article({ slug, lead, parts, sources, children }: ArticleProps) {
  const post = posts.find((item) => item.slug === slug)
  if (!post) throw new Error(`${slug} is not in posts.ts`)
  const { hash } = useLocation(), path = postPath(post)
  useSeo({
    path, title: `${post.title} | ${BRAND}`, description: post.description, language: 'fr', updated: post.updated,
    breadcrumbs: [{ name: 'Accueil', path: '/' }, { name: 'Blog', path: '/blog' }, { name: post.heading, path }],
    article: { headline: post.heading, published: post.published, section: post.category }, image: cardOf(post) ? { src: cardOf(post)!, alt: post.heading } : undefined,
  })
  useEffect(() => { const target = hash && document.getElementById(hash.slice(1)); if (target) target.scrollIntoView(); else window.scrollTo(0, 0) }, [path, hash])
  const others = [...posts.filter((item) => item !== post && item.category === post.category), ...posts.filter((item) => item !== post && item.category !== post.category)].slice(0, 3)

  return (
    <Reading>
      <header className={`${shell} grid items-end gap-10 pb-14 pt-[112px] sm:pt-[136px] lg:grid-cols-[minmax(0,1fr)_minmax(0,.62fr)] lg:gap-[clamp(48px,6vw,110px)] lg:pb-20`}>
        <div>
          <nav aria-label="Fil d’Ariane" className="text-[14.5px] tracking-[-.01em]">
            <Link to="/" className="inline-flex min-h-8 items-center underline-offset-4 hover:underline">Accueil</Link><span aria-hidden="true" className="px-2">/</span>
            <Link to="/blog" className="inline-flex min-h-8 items-center underline-offset-4 hover:underline">Blog</Link><span aria-hidden="true" className="px-2">/</span>
            <span aria-current="page">{post.heading}</span>
          </nav>
          <h1 className="mt-5 max-w-[17ch] text-balance text-[clamp(36px,4.9vw,72px)] font-medium leading-[1.03] tracking-[-.05em]">{post.heading}</h1>
          <div className="mt-7 max-w-[60ch] text-pretty text-[clamp(17px,1.35vw,20px)] font-medium leading-[1.55] tracking-[-.012em]">{lead}</div>
          <p className="mt-6 text-[14.5px] leading-[1.6] tracking-[-.01em]">Par {BRAND}, le <time dateTime={post.published}>{longDate(post.published)}</time>.{post.updated !== post.published && <> Vérifié le <time dateTime={post.updated}>{longDate(post.updated)}</time>.</>} {post.minutes} minutes de lecture.</p>
        </div>
        <Cover kind={post.cover} className="shadow-[0_34px_70px_-34px_rgba(110,74,0,.55)]" />
      </header>

      <div className={`${shell} grid gap-12 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-[clamp(48px,6vw,110px)]`}>
        <nav aria-label="Sommaire" className="lg:sticky lg:top-[104px] lg:self-start">
          <p className="text-[15px] text-[#6e6240]">Dans cet article</p>
          <ul className="mt-2">{parts.map(([id, name]) => <li key={id}><a href={`#${id}`} className="flex min-h-10 items-center text-[15.5px] font-medium leading-[1.3] tracking-[-.012em] underline-offset-4 hover:underline max-lg:min-h-11">{name}</a></li>)}</ul>
        </nav>
        <article className="guide min-w-0 max-w-[720px]">
          {children}
          <section aria-labelledby="sources">
            <h2 id="sources">Sources</h2>
            <p>Pages lues le {longDate(post.updated)}. Les conditions et les prix changent : vérifiez les vôtres avant d’agir. Cet article informe et ne remplace pas un conseil juridique.</p>
            <ul>{sources.map(([name, href]) => <li key={href}><Out href={href}>{name}</Out></li>)}</ul>
          </section>
        </article>
      </div>

      <section aria-labelledby="more" className={`${shell} pt-24 lg:pt-32`}>
        <h2 id="more" className="text-[clamp(26px,2.4vw,38px)] font-medium tracking-[-.04em]">À lire ensuite</h2>
        <ul className="mt-7 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{others.map((other) => <li key={other.slug}><PostCard post={other} /></li>)}</ul>
      </section>
    </Reading>
  )
}

/** Where the product helps with the very thing the reader is doing. One per article, and only what the app really does. */
export const Nudge = ({ title, children }: { title: string; children: ReactNode }) => (
  <aside aria-label="Banana Sub" className="mt-10 rounded-[26px] bg-[#161513] p-6 text-[#d9d4c8] sm:p-8 [&_a.nudge]:text-[#161513]">
    <p className="!mt-0 text-[clamp(21px,1.8vw,26px)] font-medium leading-[1.2] tracking-[-.035em] text-[#ffffff]">{title}</p>
    <p className="!mt-3 text-[16.5px] leading-[1.55]">{children}</p>
    <Link to="/signup" className="nudge mt-6 inline-flex h-[50px] items-center rounded-full bg-[#f9cf1f] px-6 text-[16px] !font-medium tracking-[-.015em] !no-underline transition-colors hover:bg-[#ffe06a]">Créer mon compte</Link>
    <p className="!mt-4 text-[14.5px] leading-[1.5]">Service payant, sans connexion à votre banque. <Link to="/subscription-tracker" className="!text-[#ffffff]">Voir ce qu’il fait et ne fait pas</Link></p>
  </aside>
)
