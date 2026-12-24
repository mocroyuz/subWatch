import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PostCard } from '../../blog/PostCard'
import { postPath, posts } from '../../blog/posts'
import { GUIDES } from '../../components/landing/Guide'
import { Reading } from '../../components/landing/Reading'
import { shell } from '../../components/landing/chrome'
import { useSeo } from '../../seo/seo'
import { GUIDE_PATHS } from '../../seo/site'

const [first, ...rest] = posts
/** Three to five articles beside the first one, so that the rows of three under them are always full. */
const side = rest.length <= 5 ? rest.length : [5, 4, 3].find((count) => (rest.length - count) % 3 === 0)!
const beside = rest.slice(0, side), below = rest.slice(side)

export function BlogPage() {
  useSeo({
    path: '/blog', language: 'fr', title: 'Blog : résilier, vérifier et payer moins | Banana Sub',
    description: 'Des articles vérifiés à la source pour résilier un abonnement, comprendre un prélèvement et payer moins cher en France.',
    breadcrumbs: [{ name: 'Accueil', path: '/' }, { name: 'Blog', path: '/blog' }], updated: posts.reduce((last, post) => (post.updated > last ? post.updated : last), ''),
    blog: posts.map((post) => ({ headline: post.heading, path: postPath(post), published: post.published })),
  })
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <Reading start="Retrouvez vos abonnements au même endroit">
      <header className={`${shell} pb-12 pt-[112px] sm:pt-[136px] lg:pb-16`}>
        <nav aria-label="Fil d’Ariane" className="text-[14.5px] tracking-[-.01em]"><Link to="/" className="inline-flex min-h-8 items-center underline-offset-4 hover:underline">Accueil</Link><span aria-hidden="true" className="px-2">/</span><span aria-current="page">Blog</span></nav>
        <h1 className="mt-5 max-w-[15ch] text-balance text-[clamp(42px,6.6vw,96px)] font-medium leading-[1] tracking-[-.055em]">Reprenez la main sur vos abonnements</h1>
        <p className="mt-7 max-w-[56ch] text-pretty text-[clamp(17px,1.35vw,20px)] font-medium leading-[1.55] tracking-[-.012em]">Résilier à temps, comprendre un prélèvement, payer moins. Chaque article cite ses sources et porte la date de sa vérification.</p>
      </header>

      <section aria-label="Articles" className={shell}>
        <div className="grid gap-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-[clamp(44px,5vw,90px)]">
          {first && <PostCard post={first} large level={2} />}
          <ul className="grid content-between gap-7">{beside.map((post) => <li key={post.slug}><PostCard post={post} row={side >= 5 ? 'small' : side === 4 ? 'medium' : 'large'} level={2} /></li>)}</ul>
        </div>
        {below.length > 0 && <ul className="mt-20 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{below.map((post) => <li key={post.slug}><PostCard post={post} level={2} /></li>)}</ul>}
      </section>

      <section aria-labelledby="guides" className={`${shell} pt-24 lg:pt-36`}>
        <h2 id="guides" className="text-[clamp(26px,2.4vw,38px)] font-medium tracking-[-.04em]">Les guides de fond</h2>
        <ul className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">
          {GUIDE_PATHS.map((path) => <li key={path} className="border-t border-[#f2b705]"><Link to={path} className="block py-5 underline-offset-4 hover:underline"><span className="block text-[19px] font-medium tracking-[-.025em]">{GUIDES[path].name}</span><span className="mt-1 block text-[15.5px] leading-[1.45] text-[#4d4636]">{GUIDES[path].about}</span></Link></li>)}
        </ul>
      </section>
    </Reading>
  )
}
