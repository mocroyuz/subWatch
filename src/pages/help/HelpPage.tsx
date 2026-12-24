import { HelpCenter } from '../../components/help/HelpCenter'
import { Logo } from '../../components/ui/Logo'
import { useLanguage } from '../../context/LanguageContext'

/** The public help center, readable without an account or a plan. */
export function HelpPage() {
  const { language, setLanguage } = useLanguage()

  return (
    <div className="mx-auto max-w-[908px] px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <div className="mb-8 flex items-center justify-between gap-4">
      <Logo />
      <div role="group" aria-label={language === 'fr' ? 'Langue' : 'Language'} className="flex gap-1 text-[13px]">
        {([['fr', 'Français'], ['en', 'English']] as const).map(([id, label]) => (
          <button key={id} type="button" lang={id} aria-pressed={language === id} onClick={() => setLanguage(id)}
            className={`h-9 rounded-full px-3 ${language === id ? 'font-semibold text-ink underline underline-offset-4' : 'text-ink-2 hover:text-ink'}`}>
            {label}
          </button>
        ))}
      </div>
      </div>
      <HelpCenter base="/help" />
    </div>
  )
}
