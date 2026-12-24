import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { DataTable } from '../../components/landing/Guide'
import { Reading } from '../../components/landing/Reading'
import { Reeded } from '../../components/landing/Reeded'
import { Roll } from '../../components/landing/Roll'
import { paper, shell } from '../../components/landing/chrome'
import { Glow, Rise, Tilt } from '../../components/landing/motion'
import { Banana, Reeds, Wide } from '../../components/landing/scenes'
import { useText } from '../../components/tools/kit'
import { privatePublisher, legal } from '../../data/legal'
import { useSeo } from '../../seo/seo'
import { cleanPath } from '../../seo/site'

export interface LegalSectionDef {
  id: string
  title: string
  body: ReactNode
}

/** One card at the top of a document: a promise in a few words, and the part of the text that holds it. `figure` puts it behind the reeded glass. */
export interface Essential { title: string; text: string; part: string; figure?: string }

/** Shared look for links inside legal copy. */
export const legalLinkClass =
  'font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink'

const number = (index: number) => String(index + 1).padStart(2, '0')

/** Scrolls to the section named in the URL hash, or to the top when there is none. */
function useHashScroll() {
  const { hash, pathname } = useLocation()

  useEffect(() => {
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [hash, pathname])
}

function Essentials({ cards }: { cards: Essential[] }) {
  const { text } = useText()
  const card = 'relative isolate flex h-full min-h-[300px] flex-col overflow-hidden rounded-[24px] p-6 lg:min-h-[clamp(320px,25vw,430px)] lg:p-[clamp(22px,1.8vw,32px)]'
  const title = 'block text-[25px] font-medium leading-[1.1] tracking-[-.04em] lg:text-[clamp(24px,1.85vw,33px)]'
  const words = 'mt-3 block text-[16.5px] leading-[1.42] tracking-[-.012em] text-pretty lg:text-[clamp(15.5px,1.13vw,20px)]'
  return (
    <section aria-labelledby="essentials" className={`${shell} pb-20 lg:pb-28`}>
      <h2 id="essentials" className="relative pb-[11px] text-[15px] font-normal uppercase leading-none tracking-[-.01em] text-[#5c4a12]">{text('The essentials', 'L’essentiel')}<span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,#c98d00,rgba(242,183,5,.25))]" /></h2>
      <ul className="mt-6 grid gap-5 md:grid-cols-3 lg:gap-6">
        {cards.map(({ title: name, text: body, part, figure }, index) => (
          <li key={name}>
            <Rise delay={index * .08} className="h-full">
              <Tilt turn={5} className="h-full rounded-[24px]">
                <a href={`#${part}`} className={`${card} ${figure ? 'bg-[radial-gradient(70%_80%_at_50%_44%,#f9cf1f,#ffe06a_52%,#fff6d2)]' : index ? 'bg-[#23211e] text-[#ffffff]' : paper}`}>
                  {figure ? <><Reeded /><Wide className="relative origin-left text-[clamp(96px,9vw,150px)]">{figure}</Wide></> : (
                    <>
                      <span aria-hidden="true" className={`absolute inset-0 -z-10 ${index ? 'bg-[radial-gradient(90%_60%_at_100%_0%,rgba(249,207,31,.3),transparent_70%)]' : 'bg-[radial-gradient(92%_58%_at_104%_-4%,rgba(249,207,31,.7),rgba(249,207,31,.2)_52%,transparent_76%)]'}`} />
                      <Banana className={`ld-swing w-[clamp(78px,6.4vw,112px)] ${index ? 'bg-[linear-gradient(120deg,#ffe58a,#f9cf1f)]' : 'bg-[linear-gradient(120deg,#ffd93b,#f0b400)]'}`} />
                      <Glow className="-z-10 bg-[radial-gradient(circle_at_var(--mx,50%)_var(--my,50%),rgba(249,207,31,.22),transparent_56%)]" />
                    </>
                  )}
                  <span className="relative mt-auto pt-10">
                    <span className={`${title} ${index && !figure ? 'text-[#f9cf1f]' : ''}`}>{name}</span>
                    <span className={`${words} ${index && !figure ? 'text-[#eceae4]' : figure ? 'text-[#2b271f]' : 'text-[#4d4636]'}`}>{body}</span>
                  </span>
                </a>
              </Tilt>
            </Rise>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[15px] tracking-[-.01em] text-[#5c4a12]">{text('These cards are a summary. The full text below is what applies.', 'Ces cartes résument le document. C’est le texte complet ci-dessous qui s’applique.')}</p>
    </section>
  )
}

function Contents({ sections }: { sections: LegalSectionDef[] }) {
  const { text } = useText()
  const label = text('On this page', 'Sur cette page')
  const list = (
    <ol className="mt-2">
      {sections.map(({ id, title }, index) => (
        <li key={id}><a href={`#${id}`} className="group flex min-h-9 items-center gap-3 py-1 text-[15.5px] font-medium leading-[1.3] tracking-[-.012em] max-lg:min-h-11"><span className="w-5 flex-none tabular-nums text-[#a06a00]">{index + 1}</span><span className="underline-offset-4 group-hover:underline">{title}</span></a></li>
      ))}
    </ol>
  )
  return (
    <nav aria-label={text('Contents', 'Sommaire')} className="lg:sticky lg:top-[96px] lg:max-h-[calc(100vh-112px)] lg:self-start lg:overflow-y-auto">
      <details className={`${paper} group/list rounded-[22px] px-5 py-1 lg:hidden`}>
        <summary className="flex min-h-12 cursor-pointer items-center justify-between text-[17px] font-medium tracking-[-.02em]">{label}<span aria-hidden="true" className="text-[24px] font-normal leading-none text-[#a06a00] transition-transform duration-300 group-open/list:rotate-45">+</span></summary>
        <div className="pb-3">{list}</div>
      </details>
      <div className="hidden lg:block"><p className="text-[15px] text-[#6e6240]">{label}</p>{list}</div>
    </nav>
  )
}

/** The last words of the page: whom to write to, and the other documents. */
function Ending({ path }: { path: string }) {
  const { text } = useText()
  const others: [to: string, name: string, about: string][] = ([
    ['/terms', text('Terms of service', 'Conditions d’utilisation'), text('The rules of the service, and your rights.', 'Les règles du service, et vos droits.')],
    ['/privacy', text('Privacy', 'Confidentialité'), text('What happens to your data.', 'Ce que deviennent vos données.')],
    ['/sales-terms', text('Terms of sale', 'Conditions de vente'), text('Plans, prices and cancellation.', 'Offres, prix et résiliation.')],
    ['/legal-notice', text('Legal notice', 'Mentions légales'), text('Who publishes and hosts the site.', 'Qui édite et héberge le site.')],
  ] as [string, string, string][]).filter(([to]) => to !== path)
  return (
    <>
      <section aria-labelledby="others" className={`${shell} pt-24 lg:pt-32`}>
        <h2 id="others" className="text-[clamp(26px,2.4vw,38px)] font-medium tracking-[-.04em]">{text('The other documents', 'Les autres documents')}</h2>
        <ul className="mt-6 grid gap-x-10 md:grid-cols-3">
          {others.map(([to, name, about]) => <li key={to} className="shadow-[inset_0_1px_0_#f2b705]"><Link to={to} className="block py-5 underline-offset-4 hover:underline"><span className="block text-[19px] font-medium tracking-[-.025em]">{name}</span><span className="mt-1 block text-[15.5px] leading-[1.45] text-[#4d4636]">{about}</span></Link></li>)}
        </ul>
      </section>
      <section aria-labelledby="question" className={`${shell} flex flex-col gap-8 pb-16 pt-24 lg:flex-row lg:items-end lg:justify-between lg:pt-36`}>
        <h2 id="question" className="max-w-[14ch] text-balance text-[clamp(38px,5.4vw,80px)] font-medium leading-[1.02] tracking-[-.05em]">{text('A question? Write to us.', 'Une question ? Écrivez-nous.')}</h2>
        <a href={`mailto:${legal.supportEmail}`} className="inline-flex h-[60px] max-w-full flex-none items-center justify-center self-start rounded-full bg-[#000000] px-7 text-[16.5px] font-medium tracking-[-.015em] text-[#ffffff] transition-[background-color,transform] duration-300 hover:bg-[#34302a] active:scale-[.98] lg:self-end"><Roll>{legal.supportEmail}</Roll></a>
      </section>
    </>
  )
}

interface LegalDocumentProps {
  title: string
  intro: string
  essentials?: Essential[]
  sections: LegalSectionDef[]
}

/** The legal documents, in the look of the landing page: the yellow, the large title, a few cards, then the text itself. */
export function LegalDocument({ title, intro, essentials, sections }: LegalDocumentProps) {
  const { language, text } = useText()
  const fr = language === 'fr'
  const path = cleanPath(useLocation().pathname)
  useHashScroll()
  useSeo({
    path, language, title: `${title} | ${legal.productName}`, description: intro.length > 158 ? `${intro.slice(0, intro.lastIndexOf(' ', 155))}…` : intro,
    // The terms of sale give no full seller identity yet: they stay out of search results until legal.ts does. So does a legal notice with fields to complete.
    noindex: !legal.editor.address && (path === '/sales-terms' || (path === '/legal-notice' && !privatePublisher)),
  })

  return (
    <Reading end={<Ending path={path} />}>
      <Reeds className={`-right-[16vw] -top-[120px] -z-10 w-[74vw] ${essentials ? 'h-[1150px]' : 'h-[740px]'}`} />
      <header className={`${shell} relative pb-14 pt-[112px] sm:pt-[136px] lg:pb-20`}>
        <Banana className="ld-swing absolute right-0 top-[150px] -z-10 hidden w-[clamp(150px,17vw,290px)] bg-[linear-gradient(120deg,#fff0ae,#ffdc4d)] md:block" />
        <nav aria-label={text('Breadcrumb', 'Fil d’Ariane')} className="text-[14.5px] tracking-[-.01em]">
          <Link to="/" className="inline-flex min-h-8 items-center underline-offset-4 hover:underline">{text('Home', 'Accueil')}</Link>
          <span aria-hidden="true" className="px-2">/</span>
          <span aria-current="page">{title}</span>
        </nav>
        <h1 className="mt-5 max-w-[15ch] text-balance text-[clamp(40px,6.6vw,104px)] font-medium leading-[1] tracking-[-.055em]">{title}</h1>
        <p className="mt-7 max-w-[56ch] text-pretty text-[clamp(17px,1.35vw,20px)] font-medium leading-[1.55] tracking-[-.012em]">{intro}</p>
        <p className="mt-6 text-[14.5px] tracking-[-.01em]">{fr ? `Mis à jour le ${new Date(legal.lastUpdated).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` : `Updated ${legal.lastUpdated}`}</p>
      </header>

      {essentials && <Essentials cards={essentials} />}

      <div className={`${shell} grid gap-10 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-[clamp(48px,6vw,110px)]`}>
        <Contents sections={sections} />
        <article className="guide guide-legal min-w-0 max-w-[780px]">
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-5">
              <h2 id={`${section.id}-title`}><span aria-hidden="true" className="mb-2 block text-[.5em] tabular-nums tracking-[-.02em] text-[#a06a00]">{number(index)}</span>{section.title}</h2>
              {section.body}
            </section>
          ))}
        </article>
      </div>
    </Reading>
  )
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul>{children}</ul>
}

export function LegalTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return <div className={head.length > 2 ? '[&_table]:min-w-[600px]' : '[&_table]:min-w-[440px]'}><DataTable caption={head.join(', ')} head={head} rows={rows} /></div>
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
