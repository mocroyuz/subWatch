import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '../landing/Footer'
import { Navbar } from '../landing/Navbar'
import { BootScreen } from '../ui/BootScreen'

/** Public marketing shell: the pricing route uses its own full-screen layout. */
export function SiteLayout() {
  const { pathname } = useLocation()
  const isPricingPage = pathname === '/pricing'

  return (
    <div className={isPricingPage ? 'min-h-screen bg-[#050505]' : 'flex min-h-screen flex-col'}>
      {!isPricingPage && <Navbar />}
      <main className="flex-1">
        <Suspense fallback={<BootScreen />}>
          <Outlet />
        </Suspense>
      </main>
      {!isPricingPage && <Footer />}
    </div>
  )
}
