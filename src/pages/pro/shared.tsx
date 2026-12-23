import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { PAYMENTS_ENABLED, errorMessage } from '../../lib/pro'
import { useLanguage } from '../../context/LanguageContext'

export const inputClass = 'h-10 w-full min-w-0 rounded-xl border border-line bg-white px-3 text-[13px] text-ink'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-[12px] font-medium text-ink-2">{label}{children}</label>
}

export function ProPage({ title, description, error, loading, children }: {
  title: string; description: string; error: string; loading?: boolean; children: ReactNode
}) {
  const { language } = useLanguage()
  const fr = language === 'fr'
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} action={
        <span className="rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-ink">
          {PAYMENTS_ENABLED ? 'Pro' : fr ? 'Pro · gratuit pendant l’aperçu' : 'Pro · free during preview'}
        </span>
      } />
      {error && <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger">{error}</p>}
      {loading ? <p role="status" className="text-sm text-ink-3">{fr ? 'Chargement…' : 'Loading…'}</p> : children}
    </div>
  )
}

/** Loads page data and runs writes, keeping any failure visible on the page. */
export function useData<T>(load: () => Promise<T>, initial: T) {
  const { language } = useLanguage()
  const [data, setData] = useState(initial)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const reload = useCallback(async () => {
    try {
      setData(await load())
    } catch (e) {
      setError(language === 'fr' ? ({
        'This feature is not activated on the server yet.': 'Cette fonctionnalité n’est pas encore activée sur le serveur.',
        'Something went wrong. Please try again.': 'Une erreur est survenue. Veuillez réessayer.',
      } as Record<string, string>)[errorMessage(e)] ?? errorMessage(e) : errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [load, language])
  useEffect(() => { void reload() }, [reload])
  const run = useCallback(async (action: () => Promise<unknown>) => {
    setError('')
    try {
      await action()
      await reload()
      return true
    } catch (e) {
      setError(language === 'fr' ? ({
        'This feature is not activated on the server yet.': 'Cette fonctionnalité n’est pas encore activée sur le serveur.',
        'Something went wrong. Please try again.': 'Une erreur est survenue. Veuillez réessayer.',
      } as Record<string, string>)[errorMessage(e)] ?? errorMessage(e) : errorMessage(e))
      return false
    }
  }, [reload, language])
  return { data, error, loading, run }
}
