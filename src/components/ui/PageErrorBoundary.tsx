import { Component, type ReactNode } from 'react'
import { useLanguage } from '../../context/LanguageContext'

/** Without it, one page that fails takes the whole app down and leaves an empty, dark window. */
export class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <Failure /> : this.props.children }
}

function Failure() {
  const fr = useLanguage().language === 'fr'
  return (
    <div role="alert" className="grid min-h-[60vh] place-content-center justify-items-start gap-4 px-6">
      <p className="text-[22px] font-semibold tracking-[-.03em]">{fr ? 'Cette page ne s’est pas ouverte' : 'This page did not open'}</p>
      <p className="max-w-[48ch] text-[16px] leading-7 opacity-75">{fr ? 'Vérifiez votre connexion, puis rechargez la page. Vos données sont enregistrées.' : 'Check your connection, then reload the page. Your data is saved.'}</p>
      <button type="button" onClick={() => window.location.reload()} className="h-11 rounded-full border border-current px-5 text-[15px] font-semibold hover:opacity-75">{fr ? 'Recharger la page' : 'Reload the page'}</button>
    </div>
  )
}
