import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../../lib/pro'
import { useLanguage } from '../../context/LanguageContext'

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
