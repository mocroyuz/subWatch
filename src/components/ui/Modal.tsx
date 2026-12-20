import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  size?: 'md' | 'lg'
}

/** Built on the native <dialog>, which provides focus trapping and Escape handling. */
export function Modal({ open, title, description, onClose, children, size = 'md' }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      aria-labelledby="modal-title"
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border border-line bg-canvas p-0 text-ink shadow-2xl backdrop:bg-ink/40 ${size === 'lg' ? 'max-w-2xl' : 'max-w-md'}`}
    >
      {open && (
        <div className={size === 'lg' ? 'p-5 sm:p-7' : 'p-5 sm:p-6'}>
          <div className={`flex items-start justify-between gap-4 ${size === 'lg' ? 'mb-7' : 'mb-5'}`}>
            <div className="min-w-0">
              <h2 id="modal-title" className={size === 'lg' ? 'text-xl font-semibold tracking-tight' : 'text-base font-semibold'}>
                {title}
              </h2>
              {description && <p className="mt-1.5 max-w-xl text-[13px] leading-5 text-ink-2">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-line text-ink-3 transition-colors hover:bg-sunken hover:text-ink"
            >
              <X className="size-4" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
