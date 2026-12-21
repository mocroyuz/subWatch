import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { Footer } from '../landing/Footer'
import { Navbar } from '../landing/Navbar'

/** Public marketing shell: navbar, page content, footer. */
export function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="grid min-h-[45vh] place-items-center text-sm text-ink-3" role="status">Loading page…</div>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
