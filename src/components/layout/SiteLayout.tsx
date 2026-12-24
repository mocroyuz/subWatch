import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '../landing/Footer'
import { Header } from '../landing/Header'
import { PageLoading } from '../ui/PageLoading'

/** Public shell with standalone layouts for pricing and help pages. */
export function SiteLayout() {
  const { pathname } = useLocation()
  const isPricingPage = pathname === '/pricing'
  const isCustomPlanPage = pathname === '/pricing/customize'
  const isHelpPage = pathname === '/help' || pathname.startsWith('/help/')
  const isDark = isPricingPage || isCustomPlanPage
  const isStandaloneLayout = isDark || isHelpPage

  return (
    <div className={isHelpPage ? 'min-h-screen bg-canvas' : isStandaloneLayout ? 'min-h-screen bg-black' : 'flex min-h-screen flex-col'}>
      {!isDark && <Header />}
      {/* The navbar floats: the page starts below it. */}
      <main className={isDark ? 'flex-1' : 'flex-1 pt-[68px] sm:pt-[72px]'}>
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </main>
      {!isStandaloneLayout && <Footer />}
    </div>
  )
}
