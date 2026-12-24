/** The frame of the pages made to be read, guides and blog: the yellow, the navbar and the glass footer of the landing page. No animation library here. */
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource-variable/wix-madefor-display'
import './landing.css'
import { useText } from '../tools/kit'
import { Header } from './Header'
import { QuickSignup } from './QuickSignup'
import { Roll } from './Roll'
import { footerLinks, shell, useLightPage } from './chrome'

export const longDate = (iso: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))

/** `start` is the last line of the page, next to the sign-up field. `end` takes the place of both. */
export function Reading({ start = 'Voyez ce que vous payez vraiment', end, children }: { start?: string; end?: ReactNode; children: ReactNode }) {
  const { text } = useText()
  useLightPage()
  return (
    <div style={{ fontFamily: '"Wix Madefor Display Variable", "Inter Variable", sans-serif' }} className="relative isolate overflow-clip bg-[#ffffff] text-[#161513] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-3 [&_:focus-visible]:outline-current">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[640px] bg-[linear-gradient(#f9cf1f,#ffe063_38%,#fff3c0_70%,#ffffff)]" />
      <Header />
      <main>
        {children}
        {end ?? <section aria-labelledby="start-title" className={`${shell} flex flex-col gap-8 pb-16 pt-28 lg:flex-row lg:items-end lg:justify-between lg:pt-40`}>
          <h2 id="start-title" className="max-w-[16ch] text-balance text-[clamp(34px,4.6vw,68px)] font-medium leading-[1.02] tracking-[-.05em]">{start}</h2>
          <div className="w-full max-w-[400px] flex-none lg:pb-2"><QuickSignup /></div>
        </section>}
      </main>

      <footer className="relative pb-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[calc(100%+460px)] bg-[linear-gradient(rgba(255,227,110,0),#ffe683_45%,#f9cf1f)]" />
        <div className={shell}>
          <nav aria-label={text('Footer', 'Pied de page')} className="rounded-[30px] bg-[rgba(255,255,255,.6)] p-6 shadow-[inset_0_0_0_1px_rgba(255,255,255,.65),0_30px_60px_-34px_rgba(110,74,0,.6)] sm:p-9">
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
