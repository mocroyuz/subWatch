import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { Logo } from '../ui/Logo'
import { Sidebar } from './Sidebar'

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [isOnline, setIsOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine)
  const { pathname } = useLocation()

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
    window.scrollTo(0, 0)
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
    <div className="min-h-screen bg-[#e8eeeb] text-ink">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-48 size-[620px] rounded-full bg-[#c9e2d6]/70 blur-[90px]" />
        <div className="absolute -bottom-56 right-[-120px] size-[700px] rounded-full bg-[#d5e6ed]/70 blur-[100px]" />
        <div className="absolute right-[20%] top-[-260px] size-[500px] rounded-full bg-[#f1e4d7]/60 blur-[90px]" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[258px] p-3 lg:block">
        <Sidebar />
      </aside>

      <div className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/70 bg-white/75 px-4 shadow-sm backdrop-blur-xl lg:hidden">
        <Logo to="/app" />
        <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open navigation" className="grid size-10 place-items-center rounded-full bg-white text-ink shadow-sm transition hover:bg-[#edf3ef]">
          <Menu className="size-5" />
        </button>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-[#14202a]/35 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(88vw,290px)] p-3">
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
            <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close navigation" className="absolute right-5 top-5 grid size-8 place-items-center rounded-full bg-white/80 text-ink shadow-sm">
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      <main className="relative z-10 lg:pl-[258px]">
        {!isOnline && <div role="status" className="mx-4 mt-3 rounded-xl border border-[#e4d7b8] bg-[#fbf7ed] px-4 py-2.5 text-xs leading-5 text-[#6d5830] lg:mx-8">You are offline. The app shell may remain available, but account data, imports and changes need an internet connection and are not queued.</div>}
        <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 xl:px-10 xl:py-10">
          <Outlet />
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/70 pt-5 text-[11px] text-ink-3">
            <span>Banana Sub · Your subscriptions, under control.</span>
            <span>Private by design</span>
          </footer>
        </div>
      </main>
    </div>
  )
}
