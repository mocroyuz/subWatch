import { Link } from 'react-router-dom'

const button = 'inline-flex h-12 items-center justify-center rounded-full px-7 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffffff]'

/** The public entrance: only the way in, on black whatever the theme. */
export function LandingPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center gap-3 bg-[#000000] px-4">
      <h1 className="sr-only">Banana Sub</h1>
      <Link to="/login" className={`${button} border border-[#4a4a4a] text-[#ffffff] hover:border-[#8a8a8a] hover:bg-[#161616]`}>Login</Link>
      <Link to="/signup" className={`${button} bg-[#f7d11e] text-[#111111] hover:bg-[#ffdf45]`}>Get started</Link>
    </main>
  )
}
