import { useAuth } from '../../context/AuthContext'
import { BootScreen } from './BootScreen'

/** While the file of a page arrives: the splash for people who are signed in, nothing for visitors. */
export function PageLoading() {
  const { isAuthenticated, isLoading } = useAuth()
  return isAuthenticated || isLoading ? <BootScreen /> : <div role="status" aria-busy="true" className="min-h-screen" />
}
