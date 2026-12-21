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
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
