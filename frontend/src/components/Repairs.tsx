// Closing an incident: Replaced a part (a spare, one from stock or a new one), Repaired or adjusted, or
// Nothing needed. On the road the fix takes the ride date, at home today's date. Every fix is a
// work session, so "Undo fix" (or Inventory → History) takes it back. Also "Swap tube" for a wheel.
import { useEffect, useState } from 'react'
import { api, newOpId } from '../api'
import { useApp } from '../context'
import { today, when } from '../format'
import { useApi } from '../hooks'
import type { FixOptions, FixPartOption, FixSourceOptions, SetupRow } from '../types'
import { OutcomeChoice, ReplaceForm } from './PartChange'
import { ErrorBox, Field, FormError, Loading } from './ui'
import { tr, unitWord } from '../i18n'

type Source = { kind: 'stock' | 'spare'; id: number } | { kind: 'same' | 'new' }

const srcKey = (s: Source | null) => (s ? `${s.kind}${'id' in s ? s.id : ''}` : '')

function defaultSource(o: FixSourceOptions | null): Source | null {
  if (!o) return null
  if (o.stock[0]) return { kind: 'stock', id: o.stock[0].id }
  if (o.spares[0]) return { kind: 'spare', id: o.spares[0].id }
  return { kind: 'new' }
}

// Where the new tube or tire comes from: stock, a stored spare, or a new one.
function SourcePick({ name, options, isPart, value, onChange, newLabel }: { name: string; options: FixSourceOptions; isPart: boolean; value: Source | null; onChange: (s: Source) => void; newLabel?: string }) {
  const picks: [Source, string, string][] = [
    ...options.stock.map((s): [Source, string, string] => [{ kind: 'stock', id: s.id }, tr('One from stock: {name}', { name: s.name }), tr('{qty} {unit} left', { qty: s.qty, unit: unitWord(s.unit, s.qty) })]),
    ...options.spares.map((s): [Source, string, string] => [{ kind: 'spare', id: s.id }, s.label, tr('stored spare')]),
    ...(isPart ? [[{ kind: 'same' }, tr('New item, same product'), tr('a new physical part')] as [Source, string, string]] : []),
    [{ kind: 'new' }, newLabel ?? (isPart || options.tracks_new ? tr('Newly bought item') : tr('A new one')), newLabel ? tr('not taken from stock') : isPart || options.tracks_new ? tr('tracked from now on') : tr('not taken from stock, not tracked')],
  ]
  return (
    <div className="pick-list">
      {picks.map(([s, label, hint]) => (
        <label key={srcKey(s)} className={`pick ${srcKey(value) === srcKey(s) ? 'pick-on' : ''}`}>
          <input type="radio" name={name} checked={srcKey(value) === srcKey(s)} onChange={() => onChange(s)} />
          <span>
            <strong>{label}</strong> <span className="small muted">· {hint}</span>
          </span>
        </label>
      ))}
    </div>
  )
}

type Did = 'REPLACED' | 'REPAIRED' | 'NOTHING'
type PartClose = { on: boolean; part: number | null; source: Source | null; old_outcome: string }

/**
 * Close an incident (Dirk 2026-12-06: one button instead of Fix and Solved). "What did you do?" Replaced a
 * part, Repaired or adjusted it, or Nothing needed. Only when it matters does it ask which part (an area such
 * as "Handlebar and stem" with several recorded parts) and where a new part came from. Underneath it is the
 * same fix as before (one work session; old part keeps its km; stock use; Undo fix takes it back).
 */
export function FixForm({ group, onDone, onCancel }: { group: string; onDone: () => void; onCancel: () => void }) {
  const { toast } = useApp()
  const opts = useApi<FixOptions>(`/incidents/${group}/fix-options`)
  const [did, setDid] = useState<Did | null>(null)
  const [where, setWhere] = useState<'road' | 'home' | 'other'>('road')
  const [other, setOther] = useState(today())
  const [rows, setRows] = useState<Record<number, PartClose>>({})
  const [note, setNote] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [opId] = useState(newOpId)
  useEffect(() => {
    const d = opts.data
    if (!d) return
    setRows((f) => {
      if (Object.keys(f).length) return f
      const init: Record<number, PartClose> = {}
      for (const p of d.parts) {
        if (p.repair) continue
        const only = p.candidates?.length === 1 ? p.candidates[0] : null
        const o = only ? only.options : p.options
        init[p.entry_id] = { on: true, part: only ? only.id : null, source: defaultSource(o), old_outcome: o?.suggested_outcome ?? '' }
      }
      return init
    })
  }, [opts.data])
  if (opts.loading && !opts.data) return <Loading />
  if (opts.error) return <ErrorBox error={opts.error} onRetry={opts.reload} />
  const d = opts.data
  if (!d) return null
  const at = where === 'road' ? d.ride_date : where === 'home' ? today() : other
  const todo = d.parts.filter((p) => !p.repair)
  const set = (p: FixPartOption, x: Partial<PartClose>) => setRows({ ...rows, [p.entry_id]: { ...rows[p.entry_id], ...x } })
  // the replace choices of the part: its own, or those of the part picked for an area entry
  const optionsOf = (p: FixPartOption, r: PartClose): FixSourceOptions | null =>
    p.candidates?.length ? (p.candidates.find((c) => c.id === r.part)?.options ?? null) : p.options
  const kindOf = (p: FixPartOption, r: PartClose) => (p.candidates?.length && r.part ? 'PART' : p.kind)
  async function save() {
    if (!did) return setErr(tr('Say what you did.'))
    setErr(null)
    setBusy(true)
    try {
      if (did === 'NOTHING') {
        await api.patch(`/incidents/${group}`, { resolved_on: at })
        toast(tr('Incident closed: nothing needed.'))
        return onDone()
      }
      const chosen = todo.filter((p) => rows[p.entry_id]?.on)
      if (!chosen.length) throw new Error(tr('Tick at least one part.'))
      for (const p of chosen) {
        const r = rows[p.entry_id]
        if (did === 'REPLACED' && p.candidates && p.candidates.length > 1 && !r.part) throw new Error(tr('Say which part was replaced: {label}', { label: p.label }))
      }
      const parts = todo.map((p) => {
        const r = rows[p.entry_id]
        const on = r?.on && chosen.includes(p)
        return {
          entry_id: p.entry_id,
          action: on ? did : 'NONE',
          source: on && did === 'REPLACED' ? r.source : null,
          old_outcome: (on && r.old_outcome) || null,
          component_id: on && r.part ? r.part : null,
        }
      })
      const res = await api.post<{ solved: boolean; texts: string[] }>(`/incidents/${group}/fix`, { at, parts, note: note || null }, opId)
      // parts not ticked needed nothing: the incident is closed all the same
      if (!res.solved) await api.patch(`/incidents/${group}`, { resolved_on: at })
      toast(tr('Incident closed: {texts}.', { texts: res.texts.join('; ') }))
      onDone()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const choices: [Did, string, string][] = [
    ['REPLACED', tr('Replaced a part'), tr('the old part keeps its km; the new one starts at 0')],
    ['REPAIRED', tr('Repaired or adjusted it'), tr('patched, trued, adjusted, tightened …')],
    ['NOTHING', tr('Nothing needed'), tr('it sorted itself out, or it was nothing')],
  ]
  return (
    <div className="form fix-form">
      <fieldset className="field">
        <legend className="field-label">{tr('What did you do?')}</legend>
        <div className="pick-list">
          {choices.map(([k, label, hint]) => (
            <label key={k} className={`pick ${did === k ? 'pick-on' : ''}`}>
              <input type="radio" name={`close-${group}`} checked={did === k} onChange={() => setDid(k)} />
              <span>
                <strong>{label}</strong> <span className="small muted">· {hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {did && (
        <fieldset className="field">
          <legend className="field-label">{tr('When')}</legend>
          <div className="chips">
            {(
              [
                ['road', tr('On the road ({ride_date})', { ride_date: when(d.ride_date) })],
                ['home', tr('At home (today)')],
                ['other', tr('Another day')],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className={`chip ${where === k ? 'chip-on' : ''}`}>
                <input type="radio" className="sr-only" name={`fix-when-${group}`} checked={where === k} onChange={() => setWhere(k)} />
                {label}
              </label>
            ))}
          </div>
          {where === 'other' && <input type="date" aria-label={tr('Fix date')} value={other} min={d.ride_date} onChange={(e) => setOther(e.target.value)} />}
        </fieldset>
      )}
      {d.parts
        .filter((p) => p.repair)
        .map((p) => (
          <p key={p.entry_id} className="small">
            ✓ <strong>{p.label}</strong>: {p.repair_text}
          </p>
        ))}
      {(did === 'REPLACED' || did === 'REPAIRED') &&
        todo.map((p) => {
          const r = rows[p.entry_id]
          if (!r) return null
          const o = optionsOf(p, r)
          const kind = kindOf(p, r)
          const many = (p.candidates?.length ?? 0) > 1
          return (
            <fieldset key={p.entry_id} className="field fix-part">
              {todo.length > 1 ? (
                <label className="check field-label">
                  <input type="checkbox" checked={r.on} onChange={(e) => set(p, { on: e.target.checked })} /> {p.label}
                </label>
              ) : (
                <legend className="field-label">{p.label}</legend>
              )}
              {r.on && many && (
                <Field label={did === 'REPLACED' ? tr('Which part was replaced?') : tr('Which part? (optional)')}>
                  <select
                    value={r.part ?? ''}
                    onChange={(e) => {
                      const id = e.target.value ? Number(e.target.value) : null
                      const co = p.candidates?.find((c) => c.id === id)?.options ?? null
                      set(p, { part: id, source: defaultSource(co), old_outcome: co?.suggested_outcome ?? '' })
                    }}
                  >
                    <option value="">{did === 'REPLACED' ? tr('Pick the part…') : tr('Not sure / the whole area')}</option>
                    {p.candidates!.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {r.on && did === 'REPLACED' && kind === 'SPOKE' && p.options && (
                <SourcePick name={`src-${p.entry_id}`} options={p.options} isPart={false} newLabel={tr('Spoke not from stock')} value={r.source} onChange={(s) => set(p, { source: s })} />
              )}
              {r.on && did === 'REPLACED' && kind !== 'SPOKE' && kind !== 'OTHER' && o && (
                <>
                  <SourcePick name={`src-${p.entry_id}`} options={o} isPart={kind === 'PART'} value={r.source} onChange={(s) => set(p, { source: s })} />
                  {kind === 'POSITION' && p.damage === 'TIRE' && !o.wheel_label && <p className="small muted">{tr('No wheel recorded at this position, so stored spares cannot be put on it here.')}</p>}
                  {kind === 'PART' && o.outcomes && (
                    <Field label={tr('What happened to the old part?')}>
                      <select value={r.old_outcome} onChange={(e) => set(p, { old_outcome: e.target.value })}>
                        {o.outcomes.map((x) => (
                          <option key={x.code} value={x.code}>
                            {x.label}
                            {x.code === o.suggested_outcome ? tr(' (suggested)') : ''}
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                </>
              )}
              {r.on && did === 'REPLACED' && kind === 'OTHER' && !many && (
                <p className="small muted">{tr('This part is not recorded in Bike Log, so the replacement is only noted. Add the new part under Inventory to track its km.')}</p>
              )}
            </fieldset>
          )
        })}
      {did && did !== 'NOTHING' && (
        <Field label={tr('Note (optional)')}>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr('e.g. glass shard still in the tire')} />
        </Field>
      )}
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn" onClick={onCancel}>
          {tr('Cancel')}
        </button>
        <button className="btn btn-primary" disabled={busy || !did} onClick={save}>
          {busy ? tr('Saving…') : tr('Close incident')}
        </button>
      </div>
    </div>
  )
}

// Manage parts → Swap tube: a tube tracked as a part is replaced the usual way; an untracked tube is
// taken from stock (or a new one), so the spare count drops.
export function SwapTube({ bikeId, onDone }: { bikeId: number; onDone: (text: string) => void }) {
  const [wheel, setWheel] = useState<'FRONT_WHEEL' | 'REAR_WHEEL'>('REAR_WHEEL')
  const opts = useApi<FixSourceOptions>(`/bikes/${bikeId}/position-options?wheel=${wheel}&damage=TUBE`)
  const [source, setSource] = useState<Source | null>(null)
  const [at, setAt] = useState(today())
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [opId] = useState(newOpId)
  useEffect(() => {
    if (opts.data) setSource(defaultSource({ ...opts.data, replace: true }))
  }, [opts.data])
  async function save() {
    setErr(null)
    setBusy(true)
    try {
      const r = await api.post<{ text: string }>(`/bikes/${bikeId}/swap-position`, { wheel, damage: 'TUBE', at, source }, opId)
      onDone(r.text)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <div className="chips" role="radiogroup" aria-label={tr('Which wheel')}>
        {(
          [
            ['FRONT_WHEEL', tr('Front wheel')],
            ['REAR_WHEEL', tr('Rear wheel')],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className={`chip ${wheel === k ? 'chip-on' : ''}`}>
            <input type="radio" className="sr-only" name="swap-tube-wheel" checked={wheel === k} onChange={() => setWheel(k)} />
            {label}
          </label>
        ))}
      </div>
      {opts.loading && !opts.data ? (
        <Loading />
      ) : opts.error ? (
        <ErrorBox error={opts.error} onRetry={opts.reload} />
      ) : opts.data?.installed_component_id ? (
        <ReplaceForm key={opts.data.installed_component_id} componentId={opts.data.installed_component_id} onDone={(c) => onDone(c.notice)} />
      ) : (
        opts.data && (
          <>
            <fieldset className="field">
              <legend className="field-label">{tr('New tube')}</legend>
              <SourcePick name="swap-tube-src" options={{ ...opts.data, replace: true }} isPart={false} value={source} onChange={setSource} />
            </fieldset>
            {opts.data.stock.length === 0 && <p className="small muted">{tr('No tubes in stock. Add them under Inventory → Stock so the count drops when you use one.')}</p>}
            <Field label={tr('Swapped on')}>
              <input type="date" value={at} onChange={(e) => setAt(e.target.value)} />
            </Field>
            <FormError error={err} />
            <div className="form-actions">
              <button className="btn btn-primary" disabled={busy || !source} onClick={save}>
                {tr('Swap tube')}
              </button>
            </div>
          </>
        )
      )}
    </div>
  )
}

// Manage parts → Rotate tires (Dirk 2026-11-15): one tire moves to the other wheel, the tire there comes off
// (discarded, stored ...) and a new one goes on, in one step and one work session (Undo takes all of it
// back). Each tire keeps its own record and km.
export function RotateTires({ bikeId, setup, onDone }: { bikeId: number; setup: SetupRow[]; onDone: (text: string) => void }) {
  const { meta } = useApp()
  const tireOn = (type: string) => {
    const w = setup.find((r) => r.component_type === type)
    return w ? setup.find((t) => t.component_type === 'TIRE' && t.parent_component_id === w.component_id) : undefined
  }
  const front = tireOn('FRONT_WHEEL')
  const rear = tireOn('REAR_WHEEL')
  const [from, setFrom] = useState<'FRONT_WHEEL' | 'REAR_WHEEL'>(front ? 'FRONT_WHEEL' : 'REAR_WHEEL')
  const opts = useApi<FixSourceOptions>(`/bikes/${bikeId}/position-options?wheel=${from}&damage=TIRE`)
  const [source, setSource] = useState<Source | null>(null)
  const [outcome, setOutcome] = useState('DISCARDED')
  const [label, setLabel] = useState('')
  const [price, setPrice] = useState('')
  const [at, setAt] = useState(today())
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [opId] = useState(newOpId)
  useEffect(() => {
    if (opts.data) setSource(defaultSource({ ...opts.data, replace: true }))
  }, [opts.data])
  const mover = from === 'FRONT_WHEEL' ? front : rear
  const old = from === 'FRONT_WHEEL' ? rear : front
  async function save() {
    if (!source) return
    setErr(null)
    setBusy(true)
    try {
      const p = price.trim() ? Math.round(Number(price.replace(',', '.')) * 100) : null
      if (p !== null && Number.isNaN(p)) throw new Error(tr('Price: enter an amount such as 49,90'))
      const src = source.kind === 'new' ? { kind: 'new', label: label.trim() || null, price_cents: p } : source
      // today means now (today's rides stay on the old setup); another day means after that day's rides
      const when_ = at === today() ? new Date().toISOString() : at
      const r = await api.post<{ text: string }>(`/bikes/${bikeId}/rotate-tires`, { move_from: from, at: when_, source: src, old_outcome: old ? outcome : null }, opId)
      onDone(r.text)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <fieldset className="field">
        <legend className="field-label">{tr('Which tire moves?')}</legend>
        <div className="pick-list">
          {(
            [
              ['FRONT_WHEEL', front, tr('Front tire to the rear wheel, new tire on the front')],
              ['REAR_WHEEL', rear, tr('Rear tire to the front wheel, new tire on the rear')],
            ] as const
          ).map(([k, t, text]) => (
            <label key={k} className={`pick ${from === k ? 'pick-on' : ''} ${t ? '' : 'muted'}`}>
              <input type="radio" name="rotate-from" disabled={!t} checked={from === k} onChange={() => setFrom(k)} />
              <span>
                <strong>{text}</strong>
                {t && <span className="small muted"> · {t.label}</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {old ? (
        <>
          <p className="small">
            {tr('Comes off:')} <strong>{old.label}</strong>
          </p>
          <OutcomeChoice name="rotate-outcome" outcomes={meta.dispositions} value={outcome} suggested="DISCARDED" onChange={setOutcome} />
        </>
      ) : (
        <p className="small muted">{tr('The other wheel has no tire, so nothing comes off.')}</p>
      )}
      {opts.loading && !opts.data ? (
        <Loading />
      ) : opts.error ? (
        <ErrorBox error={opts.error} onRetry={opts.reload} />
      ) : (
        opts.data && (
          <fieldset className="field">
            <legend className="field-label">{from === 'FRONT_WHEEL' ? tr('New tire on the front') : tr('New tire on the rear')}</legend>
            <SourcePick name="rotate-src" options={{ ...opts.data, replace: true }} isPart={false} value={source} onChange={setSource} />
          </fieldset>
        )
      )}
      {source?.kind === 'new' && (
        <div className="row">
          <Field label={tr('Name / label (optional)')}>
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={tr('e.g. GP5000 front')} />
          </Field>
          <Field label={tr('Price € (optional)')}>
            <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          </Field>
        </div>
      )}
      <Field label={tr('Done on')} hint={tr('Today: from now on. A past day: after that day\'s rides.')}>
        <input type="date" value={at} max={today()} onChange={(e) => setAt(e.target.value)} />
      </Field>
      <p className="small muted">{tr('Each tire keeps its own km. Undo under Inventory → History takes the whole step back.')}</p>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy || !source || !mover} onClick={save}>
          {busy ? tr('Saving…') : tr('Rotate tires')}
        </button>
      </div>
    </div>
  )
}
