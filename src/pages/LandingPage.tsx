import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { SubscriptionLogo } from '../components/dashboard/subscriptionLogos'
import { GlassBolt } from '../components/landing/GlassBolt'
import { useText } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'

const shell = 'mx-auto w-full max-w-[1320px] px-5 sm:px-10'
const pill = 'inline-flex h-11 items-center justify-center rounded-full bg-[#ffffff] px-5 text-[15px] font-medium text-[#000000] transition-colors hover:bg-[#dcdce2]'

export function LandingPage() {
  useEffect(() => {
    // The app may be in its light theme: the window around this page stays black.
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    root.style.colorScheme = root.dataset.theme = 'dark'
    return () => { root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])
  return (
    <div className="overflow-x-clip bg-[#000000] text-[#ffffff] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-3 [&_:focus-visible]:outline-[#ffffff]">
      <div className="relative flex min-h-svh flex-col">
        <GlassBolt />
        <Header />
        <Hero />
      </div>
      <Footer />
    </div>
  )
}

function Header() {
  const { text } = useText()
  const link = 'flex h-11 items-center px-3.5 text-[15px] transition-opacity hover:opacity-70'
  return (
    <header className="relative z-10">
      <div className={`${shell} grid h-20 grid-cols-[1fr_auto] items-center md:grid-cols-[1fr_auto_1fr]`}>
        <Link to="/" className="flex items-center gap-2.5 justify-self-start" aria-label="Banana Sub">
          <img src="/banana_logo.png" alt="" width={39} height={24} draggable={false} className="h-6 w-auto" />
          <span className="text-[18px] font-medium tracking-[-.03em]">Banana Sub</span>
        </Link>
        <nav aria-label={text('Main', 'Principale')} className="hidden md:flex">
          <Link to="/features" className={link}>{text('Features', 'Fonctionnalités')}</Link>
          <Link to="/about" className={link}>{text('About', 'À propos')}</Link>
          <Link to="/help" className={link}>{text('Help', 'Aide')}</Link>
        </nav>
        <Link to="/login" className={`${pill} justify-self-end`}>{text('Log in', 'Connexion')}</Link>
      </div>
    </header>
  )
}

function Hero() {
  const { text } = useText()
  return (
    <main className={`${shell} relative z-10 flex flex-1 flex-col justify-end pb-12 md:justify-center md:pb-24`}>
      <div className="md:ml-[52%]">
        <p className="flex items-center gap-2.5 text-[14.5px] text-[#d5d5dc]">
          <span className="flex -space-x-2">{['Netflix', 'Spotify', 'iCloud+'].map((name) => <SubscriptionLogo key={name} name={name} className="!size-7 !rounded-full ring-2 ring-[#000000]" />)}</span>
          {text('Netflix, Spotify, iCloud and the rest', 'Netflix, Spotify, iCloud et les autres')}
        </p>
        <h1 className="mt-4 text-[clamp(38px,4.7vw,66px)] font-normal leading-[1.12] tracking-[-.045em]">
          <span className="block whitespace-nowrap">{text('Your subscriptions,', 'Vos abonnements,')}</span>
          <span className="flex items-center gap-[.24em] whitespace-nowrap">{text('under control', 'sous contrôle')}
            <span aria-hidden="true" className="grid size-[1.06em] shrink-0 place-items-center rounded-[.24em] bg-[linear-gradient(160deg,#5a12b8,#2c0566)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.16)]"><img src="/banana_logo.png" alt="" width={715} height={433} draggable={false} className="h-auto w-[76%]" /></span>
          </span>
        </h1>
        <p className="mt-4 max-w-[40ch] text-[17px] leading-[1.5] text-pretty text-[#a5a5af]">{text('See what you pay and get warned before each payment. From €4.99 per month.', 'Voyez ce que vous payez et soyez prévenu avant chaque paiement. Dès\u00a04,99 € par mois.')}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link to="/signup" className={pill}>{text('Create my account', 'Créer mon compte')}</Link>
          <Link to="/features" className="group inline-flex h-11 items-center gap-1.5 text-[16px]">{text('See the features', 'Voir les fonctionnalités')}<ArrowRight size={17} strokeWidth={1.9} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" /></Link>
        </div>
      </div>
    </main>
  )
}

function Footer() {
  const { text } = useText()
  const { language, setLanguage } = useLanguage()
  const links = [['/help', text('Help', 'Aide')], ['/legal-notice', text('Legal notice', 'Mentions légales')], ['/terms', text('Terms of Service', 'Conditions d’utilisation')], ['/sales-terms', text('Terms of Sale', 'Conditions de vente')], ['/privacy', text('Privacy', 'Confidentialité')], ['/cancel-subscription', text('Cancel your contract', 'Résilier votre contrat')], ['/withdraw', text('Withdraw from contract', 'Se rétracter du contrat')]]
  const quiet = 'text-[14px] text-[#92929c] transition-colors hover:text-[#ffffff]'
  return (
    <footer className="relative z-10 bg-[#000000]">
      <div className={`${shell} flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6`}>
        <nav aria-label={text('Legal', 'Informations légales')} className="flex flex-wrap gap-x-6">{links.map(([to, label]) => <Link key={to} to={to!} className={`${quiet} inline-flex min-h-11 items-center`}>{label}</Link>)}</nav>
        <div role="group" aria-label={text('Language', 'Langue')} className="-mx-2 flex">
          {(['fr', 'en'] as const).map((id) => <button key={id} type="button" lang={id} aria-label={id === 'fr' ? 'Français' : 'English'} aria-pressed={language === id} onClick={() => setLanguage(id)} className={`h-11 min-w-10 px-2 ${language === id ? 'text-[14px] text-[#ffffff]' : quiet}`}>{id.toUpperCase()}</button>)}
        </div>
      </div>
    </footer>
  )
}
