import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react'
import { STATUS_LABEL } from '../format'
import type { Change, Status } from '../types'
import { tr } from '../i18n'
import { confirmAction } from './ui/confirm'
import { useModalLayer } from './ui/modal'

export { ConfirmHost } from './ui/ConfirmHost'
export { Icon } from './ui/Icon'

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge st-${status.toLowerCase()}`}>{STATUS_LABEL[status] ?? status}</span>
}

export function Tag({ children, tone = 'neutral', title }: { children: ReactNode; tone?: 'neutral' | 'warn' | 'info' | 'bad' | 'good'; title?: string }) {
  return (
    <span className={`tag tag-${tone}`} title={title}>
      {children}
    </span>
  )
}

export function Loading({ what = tr('Loading') }: { what?: string }) {
  return (
    <div className="state state-loading" role="status">
      <span className="spinner" aria-hidden /> {what}…
    </div>
  )
}

export function ErrorBox({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return (
    <div className="state state-error" role="alert">
      <strong>{tr('Something went wrong.')}</strong> {error}
      {onRetry && (
        <button className="btn btn-small" onClick={onRetry}>
          {tr('Try again')}
        </button>
      )}
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="state state-empty">
      <strong>{title}</strong>
      {children && <div>{children}</div>}
    </div>
  )
}

export function Card({ title, actions, children, className = '' }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          {title && <h2>{title}</h2>}
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export interface SheetAction {
  label: string
  onClick: () => void
  disabled?: boolean
  busy?: boolean
  danger?: boolean
}

/**
 * A dialog (docs/ux-redesign/DESIGN_SYSTEM.md, Sheet). It never closes on a click outside it (entered data
 * would be lost, Dirk 2026-12-06), only with its buttons at the bottom: Cancel (asks first when something
 * was typed) and the action button, which says what it does ("Log hot wax", "Swap chain"; decision D-02).
 * Escape = Cancel. Focus moves into the dialog and back when it closes.
 *
 * Two ways to give the action button:
 * - `primaryAction` (new dialogs): label, onClick, disabled, busy.
 * - legacy (older dialogs, until each is migrated): the single primary button in a `.form-actions` row of
 *   the content is found, hidden (with its Cancel), and pressed by the footer button, which shows its label.
 * A dialog that only shows things or has several actions (`footer="close"`, or no single save button) gets
 * a Close button instead.
 */
export function Sheet({
  title,
  onClose,
  children,
  footer = 'auto',
  primaryAction,
  subtitle,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: 'auto' | 'close'
  primaryAction?: SheetAction
  subtitle?: ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const dirty = useRef(false)
  const asking = useRef(false)
  const okTarget = useRef<HTMLButtonElement | null>(null)
  const [ok, setOk] = useState<{ disabled: boolean; label: string } | null>(null)
  const titleId = useId()
  const gone = useRef<AbortController | null>(null)
  useEffect(() => {
    const c = new AbortController()
    gone.current = c
    return () => c.abort() // a question still open when the dialog goes away goes with it
  }, [])
  const cancel = useCallback(async () => {
    if (asking.current) return
    if (dirty.current) {
      asking.current = true
      const discard = await confirmAction({ title: tr('Discard what you entered?'), confirmLabel: tr('Discard'), cancelLabel: tr('Keep editing'), danger: true, signal: gone.current?.signal })
      asking.current = false
      if (!discard) return
    }
    onClose()
  }, [onClose])
  useModalLayer(box, cancel)
  const legacy = footer !== 'close' && !primaryAction
  useEffect(() => {
    const el = body.current
    if (!el || !legacy) return
    const cancelText = tr('Cancel')
    const find = () => {
      const all = [...el.querySelectorAll<HTMLButtonElement>('.form-actions .btn-primary')]
      const shown = all.filter((b) => b.hasAttribute('data-sheet-ok') || b.offsetParent !== null)
      const target = shown.length === 1 ? shown[0] : null
      el.querySelectorAll('[data-sheet-ok],[data-sheet-hide]').forEach((b) => {
        if (b !== target && !(target && b.parentElement === target.parentElement)) {
          b.removeAttribute('data-sheet-ok')
          b.removeAttribute('data-sheet-hide')
        }
      })
      okTarget.current = target
      if (!target) return setOk(null)
      target.setAttribute('data-sheet-ok', '')
      // the content's own Cancel next to it does the same as the dialog's Cancel: hide it too
      target.parentElement?.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
        if (b !== target && b.textContent?.trim() === cancelText) b.setAttribute('data-sheet-hide', '')
      })
      const label = target.textContent?.trim() ?? ''
      setOk((o) => (o && o.disabled === target.disabled && o.label === label ? o : { disabled: target.disabled, label }))
    }
    find()
    const mo = new MutationObserver(find)
    mo.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'class', 'hidden', 'open', 'style'] })
    return () => mo.disconnect()
  }, [legacy])
  const action: SheetAction | null = primaryAction
    ? primaryAction
    : legacy && ok
      ? { label: ok.label, disabled: ok.disabled, busy: /…$/.test(ok.label), onClick: () => okTarget.current?.click() }
      : null
  return (
    <div className="sheet-backdrop">
      <div ref={box} className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <header className="sheet-head">
          <h2 id={titleId}>{title}</h2>
          {subtitle && <div className="sheet-subtitle">{subtitle}</div>}
        </header>
        <div
          className="sheet-body"
          ref={body}
          onInput={() => (dirty.current = true)}
          onChange={() => (dirty.current = true)}
        >
          {children}
        </div>
        <footer className="sheet-foot">
          <button type="button" className="btn" onClick={cancel}>
            {action ? tr('Cancel') : tr('Close')}
          </button>
          {action && (
            <button
              type="button"
              className={`btn ${action.danger ? 'btn-danger-solid' : 'btn-primary'} sheet-ok`}
              disabled={action.disabled || action.busy}
              aria-busy={action.busy || undefined}
              title={action.label}
              onClick={action.onClick}
            >
              {action.label}
            </button>
          )}
        </footer>
      </div>
    </div>
  )
}

export function FormError({ error, form = true }: { error: string | null; form?: boolean }) {
  if (!error) return null
  return (
    <div className="form-error" role="alert">
      {error} {form && <span className="muted">{tr('Your entries are kept; fix and save again.')}</span>}
    </div>
  )
}

export function ChangeNotice({ change }: { change: Change | null | undefined }) {
  if (!change) return null
  return <div className={`notice ${change.preview ? 'notice-preview' : ''}`}>{change.notice.startsWith('Preview: ') ? `${tr('Preview')}: ${change.notice.slice(9)}` : change.notice}</div>
}
