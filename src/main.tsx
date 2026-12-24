import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App, { preloadPage } from './App.tsx'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}

const container = document.getElementById('root')!
const start = () => createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// A page that the build has written as plain HTML stays on the screen until its own file is there to replace it.
if (container.childElementCount > 0) void preloadPage(window.location.pathname).then(start)
else start()
