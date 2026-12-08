import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { Icon } from './Icon'

/**
 * "⋯" button with a small menu of less frequent actions (snooze, open part …). The items are plain
 * buttons or links; a click on any of them closes the menu. Escape and a click outside close it too.
 * Keyboard (Phase 6 finishing): opened with Enter/Space, focus goes to the first item; ↑/↓ (and Home/End)
 * move between items; Tab out of the menu closes it; Escape closes it and puts focus back on the button.
 */
export function MoreMenu({
  label,
  children,
  className = '',
  text,
  primary,
}: {
  label: string
  children: ReactNode
  className?: string
  /** a text button ("Change parts ▾") instead of ⋯ */ text?: string
  /** the page's main button (Inventory's Add ▾) */ primary?: boolean
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const id = useId()
  const byKey = useRef(false)
  const pop = useRef<HTMLDivElement>(null)
  const items = () => [...(pop.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]') ?? [])]
  useEffect(() => {
    if (open && byKey.current) items()[0]?.focus()
    byKey.current = false
  }, [open])
  const onMenuKey = (e: ReactKeyboardEvent) => {
    const list = items()
    const i = list.indexOf(document.activeElement as HTMLElement)
    const go = (n: number) => {
      e.preventDefault()
      list[(n + list.length) % list.length]?.focus()
    }
    if (e.key === 'ArrowDown') go(i + 1)
    else if (e.key === 'ArrowUp') go(i < 0 ? list.length - 1 : i - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(list.length - 1)
  }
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
    <div
      className={`menu-wrap ${className}`}
      ref={ref}
      onBlur={(e) => {
        if (open && e.relatedTarget && !ref.current?.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <button
        ref={btn}
        type="button"
        className={primary ? 'btn btn-primary' : text ? 'btn btn-small' : 'btn btn-icon'}
        aria-label={text ? undefined : label}
        title={text ? undefined : label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={(e) => {
          byKey.current = !open && e.detail === 0 // Enter or Space, not a pointer click
          setOpen(!open)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault()
            byKey.current = true
            setOpen(true)
          }
        }}
      >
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
        <div
          ref={pop}
          id={id}
          className="menu-pop"
          role="menu"
          onClick={() => {
            // the item goes away with the menu: keep focus on ⋯ so a dialog opened by it returns there
            if (pop.current?.contains(document.activeElement)) btn.current?.focus({ preventScroll: true })
            setOpen(false)
          }}
          onKeyDown={onMenuKey}
        >
          {children}
        </div>
      )}
    </div>
  )
}
