import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useText } from '../tools/kit'
import { Logo } from '../ui/Logo'
import { footerLinks } from './chrome'

const year = new Date().getFullYear()
const linkClass = 'text-[13px] text-ink-2 hover:text-ink max-lg:flex max-lg:min-h-11 max-lg:items-center max-lg:text-[14px] pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center'

export function Footer() {
  const { language, text } = useText()
  const { setLanguage } = useLanguage()
  return (
    <footer className="bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-[13px] text-ink-3">{text('Keep track of your subscriptions and pay less for them.', 'Suivez vos abonnements et payez-les moins cher.')}</p>
            <div role="group" aria-label={text('Language', 'Langue')} className="-ml-2 mt-3 flex text-[13px]">
              {([['fr', 'Français'], ['en', 'English']] as const).map(([id, label]) => (
                <button key={id} type="button" lang={id} aria-pressed={language === id} onClick={() => setLanguage(id)}
                  className={`h-11 px-2 ${language === id ? 'font-semibold text-ink underline underline-offset-4' : 'text-ink-2 hover:text-ink'}`}>{label}</button>
              ))}
            </div>
          </div>
          <nav aria-label={text('Footer', 'Pied de page')} className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 sm:gap-x-10">
            {footerLinks(text).map((group) => (
              <div key={group.title}>
                <h2 className="text-[13px] text-ink-3">{group.title}</h2>
                <ul className="mt-2 lg:space-y-1.5">{group.links.map(([to, label]) => <li key={to}><Link to={to} className={linkClass}>{label}</Link></li>)}</ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="mt-10 border-t border-line pt-6 text-xs text-ink-3">© {year} Banana Sub</p>
      </div>
    </footer>
  )
}
