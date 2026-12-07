import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { Icon } from './Icon'

/**
 * "⋯" button with a small menu of less frequent actions (snooze, open part …). The items are plain
 * buttons or links; a click on any of them closes the menu. Escape and a click outside close it too.
 */
export function MoreMenu({ label, children, className = '', text, primary }: { label: string; children: ReactNode; className?: string; /** a text button ("Change parts ▾") instead of ⋯ */ text?: string; /** the page's main button (Inventory's Add ▾) */ primary?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btn.current?.focus()
      }
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <div className={`menu-wrap ${className}`} ref={ref}>
      <button ref={btn} type="button" className={primary ? 'btn btn-primary' : text ? 'btn btn-small' : 'btn btn-icon'} aria-label={text ? undefined : label} title={text ? undefined : label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        {text ? (
          <>
            {primary && <Icon name="plus" />}
            <span className="menu-text">{text}</span> <Icon name="chevronDown" size={16} />
          </>
        ) : (
          <Icon name="more" />
        )}
      </button>
      {open && (
        <div id={id} className="menu-pop" role="menu" onClick={() => setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  )
}
