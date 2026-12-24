/** The layout of the guides: the yellow, the navbar and the glass footer of the landing page, around a text made to be read. No animation library here. */
import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import '@fontsource-variable/wix-madefor-display'
import './landing.css'
import { useText } from '../tools/kit'
import { useSeo } from '../../seo/seo'
import { GUIDE_PATHS } from '../../seo/site'
import { Header } from './Header'
import { QuickSignup } from './QuickSignup'
import { Roll } from './Roll'
import { footerLinks, shell, useLightPage } from './chrome'

const GUIDES: Record<(typeof GUIDE_PATHS)[number], { name: string; about: string }> = {
  '/subscription-tracker': { name: 'Suivi d’abonnements', about: 'Ce que fait Banana Sub, pour qui, et ses limites.' },
  '/manage-subscriptions': { name: 'Gérer ses abonnements', about: 'Une méthode en six étapes, avec ou sans outil.' },
  '/best-subscription-trackers': { name: 'Comparatif des outils', about: 'Sept outils comparés sur des faits vérifiables.' },
  '/alternatives': { name: 'Alternatives', about: 'Par quoi remplacer l’outil que vous utilisez.' },
}

const longDate = (iso: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))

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
  const { text } = useText()
  const { hash } = useLocation()
  useLightPage()
  useSeo({ path, title, description, language: 'fr', updated, product, breadcrumbs: [{ name: 'Accueil', path: '/' }, { name: GUIDES[path].name, path }] })
  useEffect(() => { const target = hash && document.getElementById(hash.slice(1)); if (target) target.scrollIntoView(); else window.scrollTo(0, 0) }, [path, hash])

  return (
    <div style={{ fontFamily: '"Wix Madefor Display Variable", "Inter Variable", sans-serif' }} className="relative isolate overflow-clip bg-[#ffffff] text-[#161513] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-3 [&_:focus-visible]:outline-current">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[640px] bg-[linear-gradient(#f9cf1f,#ffe063_38%,#fff3c0_70%,#ffffff)]" />
      <Header />
      <main>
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

        <section aria-labelledby="start-title" className={`${shell} flex flex-col gap-8 pb-16 pt-28 lg:flex-row lg:items-end lg:justify-between lg:pt-40`}>
          <h2 id="start-title" className="max-w-[16ch] text-balance text-[clamp(34px,4.6vw,68px)] font-medium leading-[1.02] tracking-[-.05em]">Voyez ce que vous payez vraiment</h2>
          <div className="w-full max-w-[400px] flex-none lg:pb-2"><QuickSignup /></div>
        </section>
      </main>

      <footer className="relative pb-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[calc(100%+460px)] bg-[linear-gradient(rgba(255,227,110,0),#ffe683_45%,#f9cf1f)]" />
        <div className={shell}>
          <nav aria-label="Pied de page" className="rounded-[30px] bg-[rgba(255,255,255,.6)] p-6 shadow-[inset_0_0_0_1px_rgba(255,255,255,.65),0_30px_60px_-34px_rgba(110,74,0,.6)] sm:p-9">
            <div className="grid grid-cols-1 gap-8 min-[430px]:grid-cols-2 lg:grid-cols-4">
              {footerLinks(text).map((group) => (
                <div key={group.title}>
                  <p className="text-[15px] tracking-[-.01em] text-[#5c4a12]">{group.title}</p>
                  <ul className="mt-2">{group.links.map(([to, label]) => <li key={to}><Link to={to} className="inline-flex min-h-11 items-center text-[16.5px] font-medium tracking-[-.015em]"><Roll>{label}</Roll></Link></li>)}</ul>
                </div>
              ))}
            </div>
          </nav>
          <p className="mt-5 text-center text-[14.5px] font-medium tracking-[-.01em]">© {new Date().getFullYear()} Banana Sub</p>
        </div>
      </footer>
    </div>
  )
}

/** One part of a guide, reachable from the table of contents. */
export const Part = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section aria-labelledby={id}><h2 id={id}>{title}</h2>{children}</section>
)

/** A link to a source or to another site. */
export const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener">{children}</a>

export function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="guide-table" role="region" aria-label={caption} tabIndex={0}>
      <table style={{ minWidth: head.length > 3 ? head.length * 128 : undefined }}>
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) => column === 0 ? <th key={column} scope="row">{cell}</th> : <td key={column}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
