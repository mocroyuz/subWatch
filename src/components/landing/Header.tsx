import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import '@fontsource-variable/wix-madefor-display'
import './landing.css'
import { useAuth } from '../../context/AuthContext'
import { useText } from '../tools/kit'
import { Roll } from './Roll'

const menuButton = 'relative inline-flex h-[52px] overflow-hidden items-center justify-center whitespace-nowrap rounded-full px-7 text-[16px] font-medium tracking-[-.015em] transition-[background-color,transform] duration-300 active:scale-[.98]'

/** The white pill that floats over the public pages. `show` starts its arrival, the first of the page; `home` is the page that holds the “How it works” section.
 * It carries its own typeface, so that it looks the same on the plain pages. */
export function Header({ show = true, home = false }: { show?: boolean; home?: boolean }) {
  const { language, text } = useText()
  const { isAuthenticated } = useAuth()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }
    const outside = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false) }
    addEventListener('keydown', key); addEventListener('pointerdown', outside)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', outside) }
  }, [open])
  const link = 'flex h-11 items-center whitespace-nowrap rounded-full px-3 text-[15.5px] font-medium tracking-[-.015em] lg:px-4'
  const row = 'flex min-h-12 items-center rounded-full px-4 text-[17px] font-medium transition-colors hover:bg-[#fff3c4]'
  const how = text('How it works', 'Comment ça marche'), features = text('Features', 'Fonctionnalités'), help = text('Help', 'Aide'), login = text('Log in', 'Connexion'), signup = text('Get started', 'Commencer')
  const enter = isAuthenticated ? { to: '/app', label: text('Open app', 'Ouvrir l’app') } : { to: '/signup', label: signup }
  return (
    <header style={{ fontFamily: '"Wix Madefor Display Variable", "Inter Variable", sans-serif' }} className="fixed inset-x-0 top-0 z-40 pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] pt-2 sm:pl-[max(16px,env(safe-area-inset-left))] sm:pr-[max(16px,env(safe-area-inset-right))] sm:pt-3">
      {/* A translucent white pill that floats over the page: logo, links, then the black button. */}
      {/* The fade sits on the pill itself: on a parent, it would switch the frosted glass off until the end. */}
      <div className={`relative mx-auto flex h-[60px] w-full max-w-[940px] items-center justify-between rounded-full bg-[rgba(255,255,255,.66)] pl-5 pr-1.5 text-[#161513] backdrop-blur-[22px] backdrop-saturate-[1.6] shadow-[inset_0_0_0_1px_rgba(255,255,255,.6),0_14px_34px_-18px_rgba(110,74,0,.55),0_1px_3px_rgba(110,74,0,.1)] transition-[opacity,translate] [transition-duration:1.2s,1.4s] [transition-timing-function:cubic-bezier(.3,.08,.45,1)] ${show ? '' : 'opacity-0 motion-safe:-translate-y-2'}`}>
        <Link to="/" aria-label="Banana Sub" className="flex flex-none items-center gap-2.5 rounded-full">
          <img src="/banana_logo.webp" alt="" width={39} height={24} draggable={false} className="ld-peel h-6 w-auto" />
          <span className="whitespace-nowrap text-[18.5px] font-semibold tracking-[-.035em]">Banana Sub</span>
        </Link>
        <nav aria-label={text('Main', 'Principale')} className="hidden items-center md:flex">
          {/* Someone signed in never sees the landing page: its address opens the app. */}
          {!isAuthenticated && <a href={home ? '#how' : '/#how'} className={`${link} max-lg:hidden`}><Roll>{how}</Roll></a>}
          <Link to="/features" className={link}><Roll>{features}</Roll></Link>
          {language === 'fr' && <Link to="/blog" className={link}><Roll>Blog</Roll></Link>}
          <Link to="/help" className={link}><Roll>{help}</Roll></Link>
          {!isAuthenticated && <Link to="/login" className={link}><Roll>{login}</Roll></Link>}
        </nav>
        <Link to={enter.to} className="relative hidden h-12 flex-none items-center overflow-hidden whitespace-nowrap rounded-full bg-[#000000] px-6 text-[15.5px] font-medium tracking-[-.015em] text-[#ffffff] transition-[background-color,transform] duration-300 hover:bg-[#34302a] active:scale-[.98] md:flex"><Roll>{enter.label}</Roll></Link>
        <div ref={box} className="relative md:hidden">
          <button type="button" aria-expanded={open} aria-controls="landing-menu" aria-label={text('Menu', 'Menu')} onClick={() => setOpen(!open)} className="grid size-12 place-items-center">{open ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}</button>
          <div id="landing-menu" inert={!open} className={`absolute right-0 top-[60px] w-[256px] origin-top-right rounded-[26px] bg-[#ffffff] p-2 text-[#161513] shadow-[inset_0_0_0_1px_rgba(150,104,0,.16),0_24px_60px_-16px_rgba(120,82,0,.5)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(.19,1,.22,1)] ${open ? '' : '-translate-y-2 scale-[.97] opacity-0'}`}>
            {!isAuthenticated && <a href={home ? '#how' : '/#how'} onClick={() => setOpen(false)} className={row}>{how}</a>}
            <Link to="/features" onClick={() => setOpen(false)} className={row}>{features}</Link>
            {language === 'fr' && <Link to="/blog" onClick={() => setOpen(false)} className={row}>Blog</Link>}
            <Link to="/help" onClick={() => setOpen(false)} className={row}>{help}</Link>
            {!isAuthenticated && <Link to="/login" className={row}>{login}</Link>}
            <Link to={enter.to} className={`${menuButton} mt-1 w-full bg-[#000000] text-[#ffffff]`}>{enter.label}</Link>
          </div>
        </div>
      </div>
    </header>
  )
}
