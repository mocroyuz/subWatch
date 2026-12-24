/**
 * Building blocks of the tool pages (bills, analytics, savings…): one ink block for the figure that matters,
 * then plain lists separated by hairlines. They read the dashboard tokens, so they only work inside `.cb`.
 */
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'

export type Language = 'en' | 'fr'

/** Returns the current language and a picker that keeps French punctuation attached to its word. */
export function useText() {
  const { language } = useLanguage()
  const text = (english: string, french: string) => language === 'fr' ? french.replace(/« /g, '«\u00a0').replace(/ ([»?!:;€%])/g, '\u00a0$1') : english
  return { language: language as Language, text }
}

export const showDate = (iso: string, language: Language, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', options).format(new Date(iso.length === 10 ? `${iso}T12:00:00` : iso))

export const inputStyle = 'cb-input !h-12 !text-[15px]'
export const inkButton = 'cb-btn cb-btn-ink !h-11 !px-5 !text-[14.5px] disabled:cursor-not-allowed disabled:opacity-40'
export const quietButton = 'cb-btn cb-btn-ghost !h-10 !px-3.5 disabled:cursor-not-allowed disabled:opacity-40'
export const lineButton = 'cb-btn !h-10 disabled:cursor-not-allowed disabled:opacity-40'

export function ToolPage({ title, description, action, error, message, loading, children }: {
  title: string; description: string; action?: ReactNode; error?: string; message?: string; loading?: boolean; children: ReactNode
}) {
  const { text } = useText()
  return (
    <div className="mx-auto w-full max-w-[860px] pb-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <div className="min-w-0 max-w-[60ch]">
          <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-.04em] sm:text-[38px]">{title}</h1>
          <p className="cb-muted mt-2.5 text-[16px] leading-7">{description}</p>
        </div>
        {action}
      </header>
      {error && <p role="alert" className="mt-6 rounded-[14px] bg-[var(--cb-down-soft)] px-4 py-3 text-[15px] text-[var(--cb-down)]">{error}</p>}
      {message && <p role="status" className="mt-6 rounded-[14px] bg-[var(--cb-well)] px-4 py-3 text-[15px]">{message}</p>}
      {loading ? <p role="status" className="cb-muted mt-10 text-[16px]">{text('Loading…', 'Chargement…')}</p> : children}
    </div>
  )
}

/** The figure the page is about, and the few that explain it. */
export function Headline({ label, value, note, others = [] }: { label: string; value: string; note?: string; others?: { label: string; value: string }[] }) {
  return (
    <section className="cb-tile cb-sky mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-7 p-6 sm:p-8">
      <div className="min-w-0">
        <p className="cb-muted text-[15px]">{label}</p>
        <p className="mt-2 text-[clamp(36px,7vw,56px)] font-semibold leading-none tracking-[-.045em] [overflow-wrap:anywhere]">{value}</p>
        {note && <p className="cb-muted mt-3 text-[15px]">{note}</p>}
      </div>
      {others.length > 0 && (
        <dl className="m-0 flex flex-wrap gap-x-9 gap-y-4">
          {others.map((item) => <div key={item.label}><dt className="cb-muted text-[14px]">{item.label}</dt><dd className="m-0 mt-1 text-[21px] font-semibold tracking-[-.025em]">{item.value}</dd></div>)}
        </dl>
      )}
    </section>
  )
}

export function Section({ title, hint, action, children }: { title: string; hint?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-11">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-semibold tracking-[-.025em]">{title}</h2>
        {action}
      </div>
      {hint && <p className="cb-muted mt-1 max-w-[64ch] text-[15px] leading-6">{hint}</p>}
      <div className="mt-3.5">{children}</div>
    </section>
  )
}

export const Rows = ({ children }: { children: ReactNode }) => <ul className="m-0 list-none border-t border-[var(--cb-line-2)] p-0">{children}</ul>

export function Row({ leading, title, meta, value, valueMeta, dim, actionsWidth = '', children }: {
  leading?: ReactNode; title: ReactNode; meta?: ReactNode; value?: ReactNode; valueMeta?: ReactNode; dim?: boolean
  /** Same width on every row, so the amounts line up when the buttons differ. */
  actionsWidth?: string; children?: ReactNode
}) {
  return (
    <li className="flex min-h-[72px] flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--cb-line-2)] py-3.5">
      <div className={`flex min-w-0 flex-1 items-center gap-4 max-sm:gap-3 ${dim ? 'opacity-60' : ''}`}>
        {leading}
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold tracking-[-.01em] max-[23.4rem]:text-[15px] [overflow-wrap:break-word]">{title}</p>
          {meta && <p className="cb-muted mt-0.5 text-[14px] leading-5">{meta}</p>}
        </div>
      </div>
      {value !== undefined && (
        <div className={`text-right ${dim ? 'opacity-60' : ''}`}>
          <p className="text-[16px] font-semibold">{value}</p>
          {valueMeta && <p className="cb-muted mt-0.5 text-[14px]">{valueMeta}</p>}
        </div>
      )}
      {children && <div className={`flex flex-wrap items-center justify-end gap-1.5 max-sm:w-full ${actionsWidth}`}>{children}</div>}
    </li>
  )
}

/** Nothing to show yet: says so, and offers the next step. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="border-y border-[var(--cb-line-2)] py-9">
      <p className="text-[17px] font-semibold tracking-[-.015em]">{title}</p>
      {children && <p className="cb-muted mt-1.5 max-w-[60ch] text-[15px] leading-6">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export const Field = ({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: ReactNode }) => (
  <label className={`block min-w-0 ${wide ? 'sm:col-span-2' : ''}`}>
    <span className="mb-1.5 block text-[14.5px] font-semibold">{label}</span>
    {children}
    {hint && <span className="cb-muted mt-1.5 block text-[13.5px] leading-5">{hint}</span>}
  </label>
)

/** A form opened on demand. Escape and a click outside close it. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { text } = useText()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal() }, [])
  return (
    <dialog ref={dialog} aria-label={title} onClose={onClose} onMouseDown={(event) => { if (event.target === dialog.current) dialog.current?.close() }}
      className="cb-float cb-scroll m-auto max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-[560px] overflow-y-auto rounded-[24px] border-0 p-0 text-[var(--cb-text)] backdrop:bg-black/50">
      <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-[21px] font-semibold tracking-[-.03em]">{title}</h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={text('Close', 'Fermer')} className="cb-muted -mr-2 grid size-11 place-items-center rounded-full hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"><X size={19} aria-hidden="true" /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

/** Deleting takes two clicks on the same button, instead of a browser pop-up. */
export function ConfirmButton({ label, onConfirm, className = quietButton, ...props }: { label: string; onConfirm: () => void } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>) {
  const { text } = useText()
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!asking) return
    const timer = window.setTimeout(() => setAsking(false), 5000)
    return () => window.clearTimeout(timer)
  }, [asking])
  return (
    <button type="button" {...props} onBlur={() => setAsking(false)}
      onClick={() => { if (asking) { setAsking(false); onConfirm() } else setAsking(true) }}
      className={`${className} ${asking ? '!bg-[var(--cb-down-soft)] !text-[var(--cb-down)]' : ''}`}>
      <span aria-live="polite">{asking ? text('Click again to confirm', 'Recliquez pour confirmer') : label}</span>
    </button>
  )
}
