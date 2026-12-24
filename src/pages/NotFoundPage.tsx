import { Link } from 'react-router-dom'
import { useText } from '../components/tools/kit'
import { buttonStyles } from '../components/ui/buttonStyles'
import { useSeo } from '../seo/seo'

export function NotFoundPage() {
  const { language, text } = useText()
  useSeo({ path: '/404', language, title: `${text('Page not found', 'Page introuvable')} | Banana Sub`, description: '', noindex: true })
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-medium text-ink-3">404</p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight text-ink">{text('Page not found', 'Page introuvable')}</h1>
      <p className="mt-2 text-sm text-ink-2">{text('The page you are looking for does not exist or has moved.', 'Cette page n’existe pas ou a changé d’adresse.')}</p>
      <Link to="/" className={`${buttonStyles('secondary', 'md')} mt-6`}>
        {text('Back to home', 'Retour à l’accueil')}
      </Link>
    </div>
  )
}
