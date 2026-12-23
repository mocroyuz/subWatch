import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '../landing/Footer'
import { Navbar } from '../landing/Navbar'
import { BootScreen } from '../ui/BootScreen'

/** Public marketing shell: the pricing route uses its own full-screen layout. */
export function SiteLayout() {
  const { pathname } = useLocation()
  const isPricingPage = pathname === '/pricing'
  const isCustomPlanPage = pathname === '/pricing/customize'
  const isStandalonePricingLayout = isPricingPage || isCustomPlanPage

  return (
    <div className={isStandalonePricingLayout ? 'min-h-screen bg-[#050505]' : 'flex min-h-screen flex-col'}>
      {!isStandalonePricingLayout && <Navbar />}
      <main className="flex-1">
        <Suspense fallback={<BootScreen />}>
          <Outlet />
        </Suspense>
      </main>
      {!isStandalonePricingLayout && <Footer />}
    </div>
  )
}
