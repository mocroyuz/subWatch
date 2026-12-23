import { useEffect, useRef } from 'react'

const entryOf = (html: string) => html.match(/\/assets\/index-[\w-]+\.js/)?.[0]

/**
 * A tab left open keeps running the version it loaded. When a newer one is online,
 * the page reloads at the next page change, so nothing being typed is lost.
 */
export function useFreshVersion(pathname: string) {
  const outdated = useRef(false)
  const lastPath = useRef(pathname)

  useEffect(() => {
    if (!import.meta.env.PROD) return
    const running = entryOf(document.documentElement.innerHTML)
    if (!running) return
    let checkedAt = Date.now()

    const check = async () => {
      if (outdated.current || document.visibilityState !== 'visible' || Date.now() - checkedAt < 60_000) return
      checkedAt = Date.now()
      try {
        const response = await fetch('/index.html', { cache: 'no-store' })
        const online = response.ok ? entryOf(await response.text()) : undefined
        if (online && online !== running) outdated.current = true
      } catch { /* offline: checked again later */ }
    }

    const timer = window.setInterval(() => void check(), 5 * 60_000)
    const onVisible = () => void check()
    document.addEventListener('visibilitychange', onVisible)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [])

  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    if (outdated.current) window.location.reload()
  }, [pathname])
}
