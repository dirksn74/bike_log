// Shows the questions asked with confirmAction / askText (ui/confirm.ts). Mounted once in App. Cancel is focused first, Escape = Cancel, a click
// outside does nothing.
import { useEffect, useId, useRef, useState } from 'react'
import { type Pending, setConfirmHost } from './confirm'
import { tr } from '../../i18n'
import { useModalLayer } from './modal'

export function ConfirmHost() {
  const [items, setItems] = useState<Pending[]>([])
  useEffect(() => {
    setConfirmHost((p) => setItems((xs) => [...xs, p]))
    return () => setConfirmHost(null)
  }, [])
  const done = (p: Pending, v: string | null) => {
    p.resolve(v)
    setItems((xs) => xs.filter((x) => x.id !== p.id))
  }
  return (
    <>
      {items.map((p) => (
        <ConfirmDialog key={p.id} p={p} onDone={(v) => done(p, v)} />
      ))}
    </>
  )
}

function ConfirmDialog({ p, onDone }: { p: Pending; onDone: (v: string | null) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [text, setText] = useState(p.input?.initial ?? '')
  const titleId = useId()
  const msgId = useId()
  useModalLayer(ref, () => onDone(null), p.input ? 'input' : '.confirm-cancel')
  useEffect(() => {
    const sig = p.signal
    if (!sig) return
    const off = () => onDone(null)
    sig.addEventListener('abort', off)
    return () => sig.removeEventListener('abort', off)
  }, [p.signal, onDone])
  return (
    <div className="sheet-backdrop confirm-backdrop">
      <div
        ref={ref}
        className="sheet confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={p.message ? msgId : undefined}
        tabIndex={-1}
      >
        <div className="confirm-body">
          <h2 id={titleId}>{p.title}</h2>
          {p.message && (
            <div id={msgId} className="confirm-message">
              {p.message}
            </div>
          )}
          {p.input && (
            <label className="field">
              <span className="field-label">{p.input.label}</span>
              <input value={text} onChange={(e) => setText(e.target.value)} />
            </label>
          )}
        </div>
        <footer className="sheet-foot">
          <button type="button" className="btn confirm-cancel" onClick={() => onDone(null)}>
            {p.cancelLabel ?? tr('Cancel')}
          </button>
          <button type="button" className={`btn ${p.danger ? 'btn-danger-solid' : 'btn-primary'} confirm-ok`} onClick={() => onDone(text)}>
            {p.confirmLabel}
          </button>
        </footer>
      </div>
    </div>
  )
}
