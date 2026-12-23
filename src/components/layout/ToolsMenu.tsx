import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { motion } from 'motion/react'
import { useAccess } from '../../context/AccessContext'
import { useLanguage } from '../../context/LanguageContext'
import { canOpen } from '../../lib/access'
import { toolSections } from './navigation'

/** Opens next to the sidebar (above the bar on phones) and lists the pages included in the plan. */
export function ToolsMenu({ onClose }: { onClose: () => void }) {
  const { language } = useLanguage()
  const access = useAccess()
  const panel = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const say = (label: readonly [string, string]) => language === 'fr' ? label[1] : label[0]
  const sections = toolSections
    .map((section) => ({ ...section, items: section.items.filter((item) => access.status !== 'plan' || canOpen(access.access, item.to)) }))
    .filter((section) => section.items.length)

  useEffect(() => {
    panel.current?.querySelector('a')?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      close.current()
      document.querySelector<HTMLElement>('[data-tools-button]')?.focus()
    }
    const onDown = (event: PointerEvent) => {
      if (event.target instanceof Element && !panel.current?.contains(event.target) && !event.target.closest('[data-tools-button]')) close.current()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown) }
  }, [])

  return (
    <motion.div ref={panel} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.2 }}
      className="cb-float cb-scroll fixed inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+68px)] z-50 mx-auto max-h-[calc(100dvh-160px)] max-w-[340px] overflow-y-auto rounded-[22px] p-2 text-[var(--cb-text)] lg:absolute lg:inset-x-auto lg:bottom-auto lg:left-[calc(100%+14px)] lg:top-0 lg:mx-0 lg:max-h-[calc(100dvh-160px)] lg:w-[264px]">
      <nav aria-label={language === 'fr' ? 'Outils' : 'Tools'}>
        {sections.map((section) => (
          <div key={section.title[0]} className="pb-1">
            <p className="cb-muted px-3 pb-1 pt-2 text-[12.5px] font-medium">{say(section.title)}</p>
            {section.items.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={onClose}
                className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-[12px] px-3 text-[14px] font-medium transition-colors ${isActive ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]' : 'hover:bg-[var(--cb-well)]'}`}>
                <item.icon size={17} aria-hidden="true" className="shrink-0" />{say(item.label)}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
    </motion.div>
  )
}
