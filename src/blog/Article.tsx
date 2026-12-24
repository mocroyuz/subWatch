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
  /** What the product does about this very problem, in one line, next to the first button. */
  pitch: string
  parts: [id: string, title: string][]
  sources: [name: string, href: string][]
  children: ReactNode
}

export function Article({ slug, lead, pitch, parts, sources, children }: ArticleProps) {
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
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link to="/signup" className="inline-flex h-[54px] flex-none items-center rounded-full bg-[#000000] px-7 text-[16.5px] font-medium tracking-[-.015em] text-[#ffffff] transition-colors hover:bg-[#34302a]">Essayer Banana Sub</Link>
            <p className="max-w-[34ch] text-[15.5px] font-medium leading-[1.4] tracking-[-.012em]">{pitch}</p>
          </div>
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

/** The product as the answer: three real steps in the app, then the button. One per article, right after the first part. */
export const Solution = ({ title, steps, limit }: { title: string; steps: ReactNode[]; limit: string }) => (
  <section aria-labelledby="solution" className="rounded-[28px] bg-[#161513] p-6 text-[#d9d4c8] sm:p-9">
    <h2 id="solution" className="!text-[clamp(25px,2.5vw,37px)] !text-[#ffffff]">{title}</h2>
    <ol className="!mt-6 !list-none !pl-0">
      {steps.map((step, index) => (
        <li key={index} className="flex gap-4 !pl-0 text-[17px] leading-[1.5] [&+li]:!mt-4 [&_strong]:!text-[#ffffff]"><span aria-hidden="true" className="mt-[-1px] grid size-7 flex-none place-items-center rounded-full bg-[#f9cf1f] text-[14.5px] font-semibold text-[#161513]">{index + 1}</span><span>{step}</span></li>
      ))}
    </ol>
    <Link to="/signup" className="mt-7 inline-flex h-[52px] items-center rounded-full bg-[#f9cf1f] px-7 text-[16.5px] !text-[#161513] !no-underline transition-colors hover:bg-[#ffe06a]">Créer mon compte</Link>
    <p className="!mt-5 text-[14.5px] leading-[1.5]">{limit} <Link to="/subscription-tracker" className="!text-[#ffffff]">Voir ce que fait Banana Sub</Link></p>
  </section>
)

/** The questions as people type them, each with a short answer that stands on its own. */
export const Questions = ({ items }: { items: [question: string, answer: ReactNode][] }) => (
  <section aria-labelledby="questions">
    <h2 id="questions">Questions fréquentes</h2>
    {items.map(([question, answer]) => <div key={question}><h3>{question}</h3><p>{answer}</p></div>)}
  </section>
)
