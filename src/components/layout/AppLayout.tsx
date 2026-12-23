import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { Logo } from '../ui/Logo'
import { BootScreen } from '../ui/BootScreen'
import { Sidebar } from './Sidebar'
import { useLanguage } from '../../context/LanguageContext'

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [isOnline, setIsOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine)
  const { pathname } = useLocation()
  const { language } = useLanguage()
  const fr = language === "fr"

  useEffect(() => {
    const update = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  return (
    <div className="min-h-screen bg-[#f7f7f7] text-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] lg:block">
        <Sidebar />
      </aside>

      <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
        <Logo to="/app" />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label={fr ? "Ouvrir la navigation" : "Open navigation"}
          className="-mr-2 rounded-md p-2 text-ink-2 transition-colors hover:bg-sunken"
        >
          <Menu className="size-5" />
        </button>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={fr ? "Navigation" : "Navigation"}>
          <div className="absolute inset-0 bg-black/30" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(88vw,290px)]">
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label={fr ? "Fermer la navigation" : "Close navigation"}
              className="absolute right-2 top-3 rounded-md p-1.5 text-ink-3 hover:bg-sunken"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      <main className="min-h-screen lg:pl-[252px]">
        {!isOnline && (
          <div role="status" className="mx-4 mt-3 rounded-md border border-line-strong bg-sunken px-4 py-2.5 text-xs text-ink-2 lg:mx-8">
            {fr ? "Vous êtes hors ligne. Les données du compte et les modifications nécessitent une connexion Internet." : "You are offline. Account data and changes need an internet connection."}
          </div>
        )}
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 xl:px-10 xl:py-9">
          <Suspense fallback={<BootScreen />}>
            <Outlet />
          </Suspense>
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[11px] text-ink-3">
            <span>{fr ? "Banana Sub · Vos abonnements sous contrôle." : "Banana Sub · Your subscriptions, under control."}</span>
            <span>{fr ? "Confidentialité intégrée" : "Private by design"}</span>
          </footer>
        </div>
      </main>
    </div>
  )
}
