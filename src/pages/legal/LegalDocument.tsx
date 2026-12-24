import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { privatePublisher, legal } from '../../data/legal'
import { useLanguage } from '../../context/LanguageContext'
import { useSeo } from '../../seo/seo'
import { cleanPath } from '../../seo/site'

export interface LegalSectionDef {
  id: string
  title: string
  body: ReactNode
}

/** Shared look for links inside legal copy. */
export const legalLinkClass =
  'font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink'

const number = (index: number) => String(index + 1).padStart(2, '0')

/** Scrolls to the section named in the URL hash, or to the top when there is none. */
function useHashScroll() {
  const { hash } = useLocation()

  useEffect(() => {
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [hash])
}

function TableOfContents({ sections, language }: { sections: LegalSectionDef[]; language: 'en' | 'fr' }) {
  const fr = language === 'fr'
  const list = (
    <ol className="space-y-2 text-[13px] max-md:text-[14.5px] pointer-coarse:space-y-1">
      {sections.map((section, index) => (
        <li key={section.id} className="flex gap-3 pointer-coarse:items-center">
          <span className="w-5 flex-none tabular-nums text-ink-3">{number(index)}</span>
          <a href={`#${section.id}`} className="text-ink-2 transition-colors hover:text-ink pointer-coarse:flex pointer-coarse:min-h-9 pointer-coarse:flex-1 pointer-coarse:items-center">
            {section.title}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <nav aria-label={fr ? "Sommaire" : "Contents"} className="md:sticky md:top-24 md:self-start">
      <details className="rounded-md border border-line bg-surface px-4 py-3 md:hidden">
        <summary className="cursor-pointer text-[13px] font-medium text-ink">{fr ? "Sommaire" : "Contents"}</summary>
        <div className="mt-3">{list}</div>
      </details>
      <div className="hidden md:block">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[.14em] text-ink-3">{fr ? "Sommaire" : "Contents"}</p>
        {list}
      </div>
    </nav>
  )
}

interface LegalDocumentProps {
  title: string
  intro: string
  sections: LegalSectionDef[]
}

/** Plain, readable layout for the Terms and the Privacy Policy. */
export function LegalDocument({ title, intro, sections }: LegalDocumentProps) {
  const { language } = useLanguage()
  const fr = language === 'fr'
  const path = cleanPath(useLocation().pathname)
  useHashScroll()
  useSeo({
    path, language, title: `${title} | ${legal.productName}`, description: intro.length > 158 ? `${intro.slice(0, intro.lastIndexOf(' ', 155))}…` : intro,
    // The terms of sale give no full seller identity yet: they stay out of search results until legal.ts does. So does a legal notice with fields to complete.
    noindex: !legal.editor.address && (path === '/sales-terms' || (path === '/legal-notice' && !privatePublisher)),
  })

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      <header className="max-w-2xl">
        <p className="text-[11px] font-medium uppercase tracking-[.14em] text-ink-3">{fr ? "Juridique" : "Legal"}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">{title}</h1>
        <p className="mt-2 text-[13px] text-ink-3">{fr ? `Dernière mise à jour le ${new Date(legal.lastUpdated).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` : `Last updated ${legal.lastUpdated}`}</p>
        <p className="mt-6 text-[15px] leading-7 text-ink-2">{intro}</p>
      </header>

      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[190px_minmax(0,1fr)] md:gap-16">
        <TableOfContents sections={sections} language={language} />

        <div className="max-w-2xl divide-y divide-line border-t border-line md:border-t-0">
          {sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="py-8 first:pt-0 md:first:pt-0"
            >
              <h2
                id={`${section.id}-title`}
                className="flex items-baseline gap-3 text-[17px] font-semibold tracking-tight text-ink"
              >
                <span className="text-[13px] font-medium tabular-nums text-ink-3">{number(index)}</span>
                {section.title}
              </h2>
              <div className="mt-4 space-y-4 text-[14.5px] leading-7 text-ink-2">{section.body}</div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5 marker:text-ink-3">{children}</ul>
}

export function LegalTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-md border border-line bg-surface">
      <table className="w-full min-w-[520px] border-collapse text-left text-[13px] leading-6">
        <thead>
          <tr className="border-b border-line text-[11px] font-medium uppercase tracking-[.1em] text-ink-3">
            {head.map((cell) => (
              <th key={cell} scope="col" className="px-4 py-3 font-medium">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className={`px-4 py-3 ${cellIndex === 0 ? 'font-medium text-ink' : 'text-ink-2'}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Internal link styled for legal copy. */
export function LegalLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={legalLinkClass}>
      {children}
    </Link>
  )
}

/** The support address as a mail link, or a neutral fallback while none is configured. */
export function ContactEmail({ subject, fallback = 'our support address' }: { subject?: string; fallback?: ReactNode }) {
  if (!legal.supportEmail) return <>{fallback}</>
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : ''
  return (
    <a href={`mailto:${legal.supportEmail}${query}`} className={legalLinkClass}>
      {legal.supportEmail}
    </a>
  )
}
