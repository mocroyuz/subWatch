/** The layout of the guides, inside the frame that they share with the blog. */
import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSeo } from '../../seo/seo'
import { GUIDE_PATHS } from '../../seo/site'
import { QuickSignup } from './QuickSignup'
import { Reading, longDate } from './Reading'
import { shell } from './chrome'

export const GUIDES: Record<(typeof GUIDE_PATHS)[number], { name: string; about: string }> = {
  '/subscription-tracker': { name: 'Suivi d’abonnements', about: 'Ce que fait Banana Sub, pour qui, et ses limites.' },
  '/manage-subscriptions': { name: 'Gérer ses abonnements', about: 'Une méthode en six étapes, avec ou sans outil.' },
  '/best-subscription-trackers': { name: 'Comparatif des outils', about: 'Sept outils comparés sur des faits vérifiables.' },
  '/alternatives': { name: 'Alternatives', about: 'Par quoi remplacer l’outil que vous utilisez.' },
}

interface GuideProps {
  path: (typeof GUIDE_PATHS)[number]
  /** Title of the tab and of the search result. */
  title: string
  description: string
  updated: string
  heading: string
  intro: ReactNode
  /** The parts of the page, for its table of contents. */
  parts: [id: string, title: string][]
  product?: { description: string; features?: string[] }
  signup?: boolean
  children: ReactNode
}

export function Guide({ path, title, description, updated, heading, intro, parts, product, signup, children }: GuideProps) {
  const { hash } = useLocation()
  useSeo({ path, title, description, language: 'fr', updated, product, breadcrumbs: [{ name: 'Accueil', path: '/' }, { name: GUIDES[path].name, path }] })
  useEffect(() => { const target = hash && document.getElementById(hash.slice(1)); if (target) target.scrollIntoView(); else window.scrollTo(0, 0) }, [path, hash])

  return (
    <Reading>
        <header className={`${shell} pb-14 pt-[112px] sm:pt-[136px] lg:pb-20`}>
          <nav aria-label="Fil d’Ariane" className="text-[14.5px] tracking-[-.01em]">
            <Link to="/" className="inline-flex min-h-8 items-center underline-offset-4 hover:underline">Accueil</Link>
            <span aria-hidden="true" className="px-2">/</span>
            <span aria-current="page">{GUIDES[path].name}</span>
          </nav>
          <h1 className="mt-5 max-w-[19ch] text-balance text-[clamp(38px,6.2vw,88px)] font-medium leading-[1.02] tracking-[-.05em]">{heading}</h1>
          <div className="mt-7 max-w-[62ch] text-pretty text-[clamp(17px,1.35vw,20px)] font-medium leading-[1.55] tracking-[-.012em]">{intro}</div>
          {signup && <div className="mt-8"><QuickSignup /></div>}
          <p className="mt-6 text-[14.5px] tracking-[-.01em]">Mis à jour le <time dateTime={updated}>{longDate(updated)}</time></p>
        </header>

        <div className={`${shell} grid gap-12 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-[clamp(48px,6vw,110px)]`}>
          <nav aria-label="Sommaire" className="lg:sticky lg:top-[104px] lg:self-start">
            <p className="text-[15px] text-[#6e6240]">Sur cette page</p>
            <ul className="mt-2">{parts.map(([id, name]) => <li key={id}><a href={`#${id}`} className="flex min-h-10 items-center text-[15.5px] font-medium leading-[1.3] tracking-[-.012em] underline-offset-4 hover:underline max-lg:min-h-11">{name}</a></li>)}</ul>
          </nav>
          <article className="guide min-w-0 max-w-[760px]">{children}</article>
        </div>

        <section aria-labelledby="more" className={`${shell} pt-24 lg:pt-32`}>
          <h2 id="more" className="text-[clamp(26px,2.4vw,38px)] font-medium tracking-[-.04em]">À lire aussi</h2>
          <ul className="mt-6 grid gap-x-10 md:grid-cols-3">
            {GUIDE_PATHS.filter((other) => other !== path).map((other) => (
              <li key={other} className="border-t border-[#f2b705]"><Link to={other} className="block py-5 underline-offset-4 hover:underline"><span className="block text-[19px] font-medium tracking-[-.025em]">{GUIDES[other].name}</span><span className="mt-1 block text-[15.5px] leading-[1.45] text-[#4d4636]">{GUIDES[other].about}</span></Link></li>
            ))}
          </ul>
        </section>
    </Reading>
  )
}

/** One part of a guide, reachable from the table of contents. */
export const Part = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section aria-labelledby={id}><h2 id={id}>{title}</h2>{children}</section>
)

/** A link to a source or to another site. */
export const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener">{children}</a>

/** `fits`: short cells, all of them visible on a phone without sliding the table. */
export function DataTable({ caption, head, rows, fits }: { caption: string; head: string[]; rows: ReactNode[][]; fits?: boolean }) {
  return (
    <div className={`guide-table ${fits ? 'fits' : ''}`} role="region" aria-label={caption} tabIndex={0}>
      <table style={{ minWidth: !fits && head.length > 3 ? head.length * 128 : undefined }}>
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) => column === 0 ? <th key={column} scope="row">{cell}</th> : <td key={column}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
