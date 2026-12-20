import { Link } from 'react-router-dom'
import { buttonStyles } from '../components/ui/buttonStyles'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-medium text-ink-3">404</p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-ink-2">The page you are looking for does not exist or has moved.</p>
      <Link to="/" className={`${buttonStyles('secondary', 'md')} mt-6`}>
        Back to home
      </Link>
    </div>
  )
}
