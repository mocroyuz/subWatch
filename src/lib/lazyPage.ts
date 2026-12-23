import { lazy, type ComponentType } from 'react'

const RELOADED_AT = 'subwatch.reloaded-at'

/** Reloads at most once every 30 seconds, so a page that keeps failing cannot reload forever. */
function reloadOnce() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT) ?? 0) < 30_000) return false
    sessionStorage.setItem(RELOADED_AT, String(Date.now()))
  } catch {
    return false
  }
  window.location.reload()
  return true
}

/**
 * A page loaded on demand. Each release renames the page files, so a tab opened before it asks for files
 * that are gone: the address is already the new page's, and a reload opens it in the current version.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- same bound as React.lazy: pages have different props
export function lazyPage<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  const page = lazy(() => load().catch((cause: unknown) => {
    // Offline, a reload would lose the page being shown for nothing.
    if (navigator.onLine && reloadOnce()) return new Promise<never>(() => undefined)
    throw cause
  }))
  return Object.assign(page, { preload: () => void load().catch(() => undefined) })
}
