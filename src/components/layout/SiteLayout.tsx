import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '../landing/Footer'
import { Navbar } from '../landing/Navbar'
import { PageLoading } from '../ui/PageLoading'

/** Public shell with standalone layouts for pricing and help pages. */
export function SiteLayout() {
  const { pathname } = useLocation()
  const isPricingPage = pathname === '/pricing'
  const isCustomPlanPage = pathname === '/pricing/customize'
  const isHelpPage = pathname === '/help' || pathname.startsWith('/help/')
  const isStandaloneLayout = isPricingPage || isCustomPlanPage || isHelpPage

  return (
    <div className={isHelpPage ? 'min-h-screen bg-canvas' : isStandaloneLayout ? 'min-h-screen bg-black' : 'flex min-h-screen flex-col'}>
      {!isStandaloneLayout && <Navbar />}
      <main className="flex-1">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </main>
      {!isStandaloneLayout && <Footer />}
    </div>
  )
}
