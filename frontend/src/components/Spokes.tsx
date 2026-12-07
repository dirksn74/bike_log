import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, newOpId } from '../api'
import { useApp } from '../context'
import { today, when } from '../format'
import { useApi } from '../hooks'
import type { SpokeBreak, SpokeInfo } from '../types'
import { Field, FormError, Tag } from './ui'
import { confirmAction } from './ui/confirm'
import { tr, unitWord } from '../i18n'

// Broken spokes on a wheel (DECISIONS 109): when each one broke and when it was replaced. After the limit
// (Settings, default 3) since the wheel was laced, the wheel shows "replace the wheel (or re-lace it)".

interface StockLine {
  id: number
  name: string
  unit: string
  component_type: string | null
  tracking_mode: string
  stock: { qty: number } | null
}

function spokeTone(sp: SpokeInfo): 'bad' | 'warn' | 'neutral' {
  return sp.broken >= sp.relace_after || sp.open > 0 ? 'bad' : sp.broken === sp.relace_after - 1 ? 'warn' : 'neutral'
}

export function SpokeCount({ sp }: { sp: SpokeInfo }) {
  return (
    <>
      <Tag tone={spokeTone(sp)}>
        {tr('{broken} of {relace_after} broken spokes', { broken: sp.broken, relace_after: sp.relace_after })}{sp.since ? tr(' since {date}', { date: when(sp.since) }) : ''}
      </Tag>
      {sp.open > 0 && <Tag tone="bad">{sp.open} {tr('not replaced yet')}</Tag>}
      {sp.broken >= sp.relace_after && <Tag tone="bad">{tr('Replace the wheel (or re-lace it)')}</Tag>}
    </>
  )
}

function SpokeSource({ value, onChange, lines }: { value: string; onChange: (v: string) => void; lines: StockLine[] }) {
  return (
    <Field label={tr('New spoke from')} hint={lines.length ? undefined : tr('Spare spokes kept at home go under Inventory → Add spare stock (type Spokes).')}>
      <select aria-label={tr('New spoke from')} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{tr('Not from my stock (shop, other)')}</option>
        {lines.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name} ({l.stock?.qty ?? 0} {unitWord(l.unit, l.stock?.qty ?? 0)} {tr('at home)')}
          </option>
        ))}
      </select>
    </Field>
  )
}

// Log a broken spoke, mark one replaced later, see (and correct) the wheel's history.
export function BrokenSpokes({ wheelId, info, onChange }: { wheelId: number; info: SpokeInfo; onChange: () => void }) {
  const { toast } = useApp()
  const consumables = useApi<StockLine[]>('/consumables')
  const lines = (consumables.data ?? []).filter((l) => l.component_type === 'SPOKES' && l.tracking_mode === 'COUNTED' && (l.stock?.qty ?? 0) >= 1)
  const [f, setF] = useState({ broke_on: today(), replaced: 'no', replaced_on: today(), source: '', note: '' })
  const [later, setLater] = useState<{ group: string; on: string; source: string } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [opId, setOpId] = useState(newOpId)
  async function run(fn: () => Promise<unknown>, msg: string) {
    setErr(null)
    setBusy(true)
    try {
      await fn()
      toast(msg)
      setOpId(newOpId())
      setLater(null)
      onChange()
      consumables.reload()
      return true
    } catch (e) {
      setErr((e as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }
  async function save() {
    const replaced = f.replaced === 'yes'
    const n = info.broken + 1
    const ok = await run(
      () =>
        api.post(
          `/components/${wheelId}/broken-spokes`,
          { broke_on: f.broke_on, replaced_on: replaced ? f.replaced_on : null, stock_line_id: replaced && f.source ? Number(f.source) : null, note: f.note || null },
          opId,
        ),
      tr('Broken spoke logged ({n} of {relace_after}){x}.{x2}', { n, relace_after: info.relace_after, x: replaced ? tr(', replaced') : tr(', not replaced yet'), x2: n >= info.relace_after ? tr(' Time to replace the wheel (or re-lace it).') : '' }),
    )
    if (ok) setF({ ...f, note: '', source: '' })
  }
  return (
    <div className="form broken-spokes">
      <p className="small">
        <SpokeCount sp={info} />
      </p>
      <h3>{tr('Log a broken spoke')}</h3>
      <div className="row">
        <Field label={tr('Broke on')}>
          <input type="date" aria-label={tr('Broke on')} value={f.broke_on} onChange={(e) => setF({ ...f, broke_on: e.target.value })} />
        </Field>
        <Field label={tr('Replaced?')}>
          <select aria-label={tr('Replaced?')} value={f.replaced} onChange={(e) => setF({ ...f, replaced: e.target.value })}>
            <option value="no">{tr('Not yet')}</option>
            <option value="yes">{tr('Yes')}</option>
          </select>
        </Field>
        {f.replaced === 'yes' && (
          <Field label={tr('Replaced on')}>
            <input type="date" aria-label={tr('Replaced on')} value={f.replaced_on} min={f.broke_on} onChange={(e) => setF({ ...f, replaced_on: e.target.value })} />
          </Field>
        )}
      </div>
      {f.replaced === 'yes' && <SpokeSource value={f.source} onChange={(v) => setF({ ...f, source: v })} lines={lines} />}
      <Field label={tr('Note (optional)')}>
        <input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={tr('e.g. drive side, on the cobbles')} />
      </Field>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy || !f.broke_on} onClick={save}>
          {tr('Save broken spoke')}
        </button>
      </div>
      <details className="spoke-history" open={info.breaks.length > 0}>
        <summary>
          <strong>{tr('Broken spokes on this wheel')}</strong> <span className="muted small">({info.breaks.length})</span>
        </summary>
        {info.breaks.length === 0 && <p className="small muted">{tr('None so far.')}</p>}
        <ul className="list rows">
          {info.breaks.map((b: SpokeBreak, i) => (
            <li key={b.group ?? `e${b.event_id ?? i}`} data-broke={b.broke_on}>
              <span>
                {tr('Broke')} {when(b.broke_on)} ·{' '}
                {b.replaced_on ? (
                  <>{tr('replaced')} {when(b.replaced_on)}</>
                ) : b.repair ? (
                  <>{b.repair_text ?? tr('repaired')}</>
                ) : (
                  <strong>{tr('not replaced yet')}</strong>
                )}
                {b.note && <span className="muted"> · {b.note}</span>}
                {b.ride_id && (
                  <>
                    {' '}
                    · <Link to={`/rides?open=${b.ride_id}`}>{tr('ride')}</Link>
                  </>
                )}
                {!b.counted && <span className="muted"> {tr('· before the last re-lace')}</span>}
              </span>
              {b.group && (
                <span className="row-actions">
                  {!b.repair && (
                    <button className="btn btn-small" onClick={() => setLater({ group: b.group!, on: today(), source: '' })}>
                      {tr('Mark replaced')}
                    </button>
                  )}
                  <button className="btn btn-small" disabled={busy} onClick={async () => (await confirmAction({ title: tr('Remove this broken spoke?'), message: tr('Logged by mistake. A spoke taken from stock goes back.'), confirmLabel: tr('Remove spoke'), danger: true })) && run(() => api.post(`/components/${wheelId}/broken-spokes/${b.group}/remove`, {}), tr('Broken spoke removed.'))}>
                    {tr('Remove')}
                  </button>
                </span>
              )}
              {later?.group === b.group && (
                <div className="form spoke-later">
                  <div className="row">
                    <Field label={tr('Replaced on')}>
                      <input type="date" aria-label={tr('Replaced on (later)')} value={later.on} min={b.broke_on} onChange={(e) => setLater({ ...later, on: e.target.value })} />
                    </Field>
                    <SpokeSource value={later.source} onChange={(v) => setLater({ ...later, source: v })} lines={lines} />
                  </div>
                  <div className="form-actions">
                    <button className="btn btn-primary btn-small" disabled={busy || !later.on} onClick={() => run(() => api.post(`/components/${wheelId}/broken-spokes/${b.group}/replaced`, { replaced_on: later.on, stock_line_id: later.source ? Number(later.source) : null }, opId), tr('Spoke marked as replaced.'))}>
                      {tr('Save')}
                    </button>
                    <button className="btn btn-small" onClick={() => setLater(null)}>
                      {tr('Cancel')}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
        <p className="small muted">{tr('A new wheel, a re-lace or a new spoke set starts the count again; older breaks stay in the list. The limit is under Settings.')}</p>
      </details>
    </div>
  )
}

// The spokes on a wheel as one part (a set): type, count and lengths (drive / non-drive side on the rear).
export function AddSpokesForm({ wheelId, wheelLabel, rear, defaultAt, onDone }: { wheelId: number; wheelLabel: string; rear: boolean; defaultAt: string; onDone: () => void }) {
  const [f, setF] = useState({ label: tr('Spokes {label}', { label: wheelLabel }), model: '', count: '', length: '', drive: '', nondrive: '', nipples: '', at: defaultAt })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [opId] = useState(newOpId)
  const num = (v: string) => (v.trim() ? Number(v.replace(',', '.')) : undefined)
  async function save() {
    if (busy) return
    setErr(null)
    setBusy(true)
    try {
      const specs = Object.fromEntries(
        Object.entries({ model: f.model.trim() || undefined, count: num(f.count), length_mm: num(f.length), length_drive_mm: num(f.drive), length_non_drive_mm: num(f.nondrive), nipples: f.nipples.trim() || undefined }).filter(([, v]) => v !== undefined),
      )
      if (Object.values(specs).some((v) => typeof v === 'number' && Number.isNaN(v))) throw new Error(tr('Count and lengths are numbers, e.g. 24 or 288'))
      await api.post('/components', { component_type: 'SPOKES', label: f.label, prior_usage: 'UNKNOWN', specs, install: { parent_component_id: wheelId, slot: 'SPOKES', at: f.at } }, opId)
      onDone()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <div className="row">
        <Field label={tr('Name')}>
          <input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
        </Field>
        <Field label={tr('Spoke model')}>
          <input value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} placeholder={tr('e.g. Sapim CX-Ray, DT Aerolite')} />
        </Field>
      </div>
      <div className="row">
        <Field label={tr('Number of spokes')}>
          <input inputMode="numeric" value={f.count} onChange={(e) => setF({ ...f, count: e.target.value })} placeholder="e.g. 24" />
        </Field>
        {rear ? (
          <>
            <Field label={tr('Length drive side (mm)')}>
              <input inputMode="decimal" value={f.drive} onChange={(e) => setF({ ...f, drive: e.target.value })} />
            </Field>
            <Field label={tr('Length non-drive side (mm)')}>
              <input inputMode="decimal" value={f.nondrive} onChange={(e) => setF({ ...f, nondrive: e.target.value })} />
            </Field>
          </>
        ) : (
          <Field label={tr('Length (mm)')}>
            <input inputMode="decimal" value={f.length} onChange={(e) => setF({ ...f, length: e.target.value })} />
          </Field>
        )}
      </div>
      <Field label={tr('Nipples (optional)')}>
        <input value={f.nipples} onChange={(e) => setF({ ...f, nipples: e.target.value })} placeholder={tr('e.g. alloy, 14 mm')} />
      </Field>
      <details className="small">
        <summary>
          {tr('In the wheel since')} {f.at ? when(f.at) : '—'} {f.at === defaultAt ? tr('(the day the wheel was bought)') : ''}{tr('. Wheel re-built later?')}
        </summary>
        <Field label={tr('On the wheel since')} hint={tr('Only if the wheel was re-laced after you bought it. Broken spokes count from here.')}>
          <input type="date" max={today()} value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} />
        </Field>
      </details>
      <p className="small muted">{tr('Leave what you don\'t know empty. Spare spokes for repairs go under Inventory → Add spare stock (type Spokes), so a broken spoke can take one from there.')}</p>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy || !f.label.trim()} onClick={save}>
          {tr('Add spokes')}
        </button>
      </div>
    </div>
  )
}
