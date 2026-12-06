import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { STATUS_LABEL } from '../format'
import type { Change, Status } from '../types'
import { tr } from '../i18n'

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

/**
 * A dialog. It never closes on a click outside it (entered data would be lost, Dirk 2026-12-06), only with
 * its buttons at the bottom: Cancel (asks first when something was typed) and OK. OK presses the dialog's
 * own save button: the single primary button in a `.form-actions` row of the content, which is then hidden
 * (with its Cancel) so the dialog shows one clear OK / Cancel pair. A dialog that only shows things or has
 * several actions (`footer="close"`, or no single save button) gets a Close button instead.
 */
export function Sheet({ title, onClose, children, footer = 'auto' }: { title: string; onClose: () => void; children: ReactNode; footer?: 'auto' | 'close' }) {
  const body = useRef<HTMLDivElement>(null)
  const dirty = useRef(false)
  const okTarget = useRef<HTMLButtonElement | null>(null)
  const [ok, setOk] = useState<{ disabled: boolean; label: string } | null>(null)
  const cancel = useCallback(() => {
    if (dirty.current && !window.confirm(tr('Discard what you entered?'))) return
    onClose()
  }, [onClose])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && cancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cancel])
  useEffect(() => {
    const el = body.current
    if (!el || footer === 'close') return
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
  }, [footer])
  const okIsBusy = ok && /…$/.test(ok.label)
  return (
    <div className="sheet-backdrop">
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <header className="sheet-head">
          <h2>{title}</h2>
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
            {ok ? tr('Cancel') : tr('Close')}
          </button>
          {ok && (
            <button
              type="button"
              className="btn btn-primary sheet-ok"
              disabled={ok.disabled}
              title={ok.label}
              onClick={() => okTarget.current?.click()}
            >
              {okIsBusy ? ok.label : tr('OK')}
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
  return <div className={`notice ${change.preview ? 'notice-preview' : ''}`}>{change.notice}</div>
}
