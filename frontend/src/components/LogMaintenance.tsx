import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, newOpId } from '../api'
import { useApp } from '../context'
import { toCents, today } from '../format'
import { useApi } from '../hooks'
import type { ActionDef, Bike, EventRow, SetupRow, Status, Task } from '../types'
import { STATUS_LABEL } from '../format'
import ShopPicker from './ShopPicker'
import { Field, FormError, Loading } from './ui'
import { tr, codeText, trn, lc, locale } from '../i18n'

interface Props {
  bikeId?: number | null
  componentId?: number | null
  actionCode?: string | null
  /** the bike's reminders: what is due now is offered first, with exactly the due parts ticked */
  tasks?: Task[]
  onDone: (msg: string) => void
}

const NOW = ['OVERDUE', 'DUE', 'ATTENTION']

interface BikeDetail extends Bike {
  setup: SetupRow[]
  events?: EventRow[]
}

const applies = (a: ActionDef, type: string) => a.targets.includes('*') || a.targets.includes(type)
const onBike = (a: ActionDef) => a.targets.includes('BIKE')

/** The outcome a measurement implies, as the server will set it when no outcome is picked. */
function implied(a: ActionDef, raw: string, unit: string): string | null {
  const v = Number(raw.replace(',', '.'))
  if (!a.limits?.length || !raw || Number.isNaN(v)) return null
  if (unit && a.unit && unit.trim().toLowerCase() !== a.unit.toLowerCase()) return null
  const hit = a.limits.find((l) => (l.below ? v <= l.value : v >= l.value))
  return hit ? hit.outcome : 'OK'
}

/** The action's name without the explanation in brackets: "Lube chain (oil / drip)" → "Lube chain". */
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const shortName = (a: ActionDef) => a.name.replace(/\s*\(.*\)\s*$/, '')

/**
 * The save button says what is saved, in a few words (Dirk 2026-12-07): "Save inspection", "Save
 * measurement", "Save hot wax"; never the full technical description of the job.
 */
function saveLabel(a: ActionDef): string {
  switch (a.kind) {
    case 'INSPECT':
      return tr('Save inspection')
    case 'MEASURE':
      return tr('Save measurement')
    case 'CHARGE':
      return tr('Save charge')
    case 'CLEAN':
      return tr('Save cleaning')
    case 'REPAIR':
      return tr('Save repair')
    case 'LUBRICATE':
      return a.code === 'WAX_HOT' ? tr('Save hot wax') : a.code === 'WAX_LIQUID' ? tr('Save top-up') : a.code === 'LUBE' ? tr('Save lube') : tr('Save {action}', { action: lc(shortName(a)) })
    default:
      return tr('Save service')
  }
}

// "All actions": grouped by kind, each group folded, so the full list is findable but never all on screen
const KINDS: [string, string][] = [
  ['INSPECT', tr('Inspections')],
  ['MEASURE', tr('Measurements')],
  ['LUBRICATE', tr('Wax and lube')],
  ['CLEAN', tr('Cleaning')],
  ['SERVICE', tr('Service')],
  ['REPAIR', tr('Repairs')],
  ['CHARGE', tr('Charging')],
]

/** "Done: a; b. Not done: c. <own text>" so the entry records which checklist jobs were ticked. */
function checklistText(items: string[], ticked: string[], own: string): string {
  const done = items.filter((i) => ticked.includes(i))
  const open = items.filter((i) => !ticked.includes(i))
  return [done.length ? tr('Done: {join}.', { join: done.join('; ') }) : '', open.length ? tr('Not done: {join}.', { join: open.join('; ') }) : '', own.trim()].filter(Boolean).join(' ')
}

/** Short, contextual maintenance entry: bike → action → installed parts preselected → date → save. */
export default function LogMaintenance({ bikeId, componentId, actionCode, tasks, onDone }: Props) {
  const { meta } = useApp()
  const bikes = useApi<Bike[]>('/bikes')
  const comp = useApi<{ id: number; label: string; component_type: string; location: { bike_id?: number | null }; service_status: Task[]; events?: EventRow[] }>(componentId ? `/components/${componentId}` : null)
  const [bike, setBike] = useState<number | null>(bikeId ?? null)
  const detail = useApi<BikeDetail>(bike && !componentId ? `/bikes/${bike}` : null)
  const [action, setAction] = useState<string | null>(actionCode ?? null)
  const [selected, setSelected] = useState<number[]>(componentId ? [componentId] : [])
  const [form, setForm] = useState({ at: today(), symptom: '', work_done: '', outcome: '', measurement_value: '', measurement_unit: '', consumable_id: '', consumable_qty: '', notes: '', cost: '', shop: '' })
  const [ticked, setTicked] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [opId] = useState(newOpId)
  const consumables = useApi<{ id: number; name: string; kind: string; unit: string }[]>('/consumables')

  useEffect(() => {
    if (!bike && !componentId && bikes.data?.length) setBike(bikes.data.find((b) => b.status === 'ACTIVE')?.id ?? bikes.data[0].id)
  }, [bikes.data, bike, componentId])

  const setup = useMemo(() => detail.data?.setup ?? [], [detail.data])
  const actions = useMemo(() => {
    if (componentId && comp.data) return meta.actions.filter((a) => applies(a, comp.data!.component_type))
    const types = new Set(setup.map((s) => s.component_type))
    return meta.actions.filter((a) => [...types].some((t) => applies(a, t)) && !a.targets.includes('*'))
      .concat(meta.actions.filter(onBike))
      .concat(meta.actions.filter((a) => a.targets.includes('*')))
  }, [meta.actions, setup, componentId, comp.data])
  const act = meta.actions.find((a) => a.code === action) ?? null
  const bikeLevel = !!act && !componentId && onBike(act)
  // waxing and lubing the chain: the product, no amount or cost (Dirk 2026-11-02)
  const lube = act?.kind === 'LUBRICATE'
  const candidates = act && !componentId && !bikeLevel ? setup.filter((s) => applies(act, s.component_type)) : []

  // due now on this bike, one chip per job with the parts it is due on ("Inspect tire (2)")
  const due = useMemo(() => {
    if (componentId || !tasks) return []
    const out: { code: string; name: string; parts: number[] }[] = []
    for (const t of tasks) {
      if (!NOW.includes(t.status) || t.component_id === null || t.bike_id !== bike) continue
      if (!meta.actions.some((a) => a.code === t.action_code)) continue
      const hit = out.find((x) => x.code === t.action_code)
      if (hit) {
        if (!hit.parts.includes(t.component_id)) hit.parts.push(t.component_id)
      } else out.push({ code: t.action_code, name: t.name, parts: [t.component_id] })
    }
    return out
  }, [tasks, componentId, bike, meta.actions])
  const [dueParts, setDueParts] = useState<number[] | null>(null)
  const [changing, setChanging] = useState(!actionCode)
  const [showAll, setShowAll] = useState(false)
  const [query, setQuery] = useState('')
  // what you log most on this bike (or part), then the quick jobs: at most six, besides what is due now
  const suggested = useMemo(() => {
    const events = (componentId ? comp.data?.events : detail.data?.events) ?? []
    const count = new Map<string, number>()
    for (const e of events) if (!e.voided) count.set(e.action_code, (count.get(e.action_code) ?? 0) + 1)
    const known = new Set(actions.map((a) => a.code))
    const frequent = [...count.entries()].filter(([c]) => known.has(c)).sort((a, b) => b[1] - a[1]).map(([c]) => c)
    const dueCodes = new Set(due.map((d) => d.code))
    const codes = [...new Set([...frequent, ...actions.filter((a) => a.quick).map((a) => a.code)])].filter((c) => !dueCodes.has(c))
    return codes.slice(0, 6).map((c) => actions.find((a) => a.code === c)!)
  }, [actions, due, componentId, comp.data, detail.data])
  const found = query.trim() ? actions.filter((a) => a.name.toLowerCase().includes(query.trim().toLowerCase())) : []

  useEffect(() => {
    // preselect every installed part the action applies to (e.g. both tires for "top up sealant"), or only the
    // parts it is due on when picked from "Due now"
    setTicked([])
    if (act && !componentId) setSelected(dueParts ?? setup.filter((s) => applies(act, s.component_type) && !act.targets.includes('*')).map((s) => s.component_id))
  }, [action, dueParts]) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (code: string, parts: number[] | null = null) => {
    setDueParts(parts)
    setAction(code)
    // the choice folds the list away: the chosen job and "Change action" stay (Dirk 2026-12-07)
    setChanging(false)
    setShowAll(false)
    setQuery('')
  }
  // the part's open reminders for this job, as the backend computed them
  const open = componentId && act ? (comp.data?.service_status ?? []).filter((t) => t.action_code === act.code && t.status !== 'OK') : []

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  // an inspection needs its result and a measurement its value; everything else is optional
  const needOutcome = !!act && act.kind === 'INSPECT' && act.fields.includes('outcome') && act.outcomes.length > 0
  const needValue = !!act && act.kind === 'MEASURE' && act.fields.includes('measurement')
  const valueBad = !!form.measurement_value && Number.isNaN(Number(form.measurement_value.replace(',', '.')))
  const missing = !act ? tr('Pick what you did.') : !bikeLevel && !selected.length ? tr('Pick at least one part.') : needOutcome && !form.outcome ? tr('Pick the result of the inspection.') : needValue && (!form.measurement_value || valueBad) ? tr('Enter the measured value, e.g. 0.5.') : null

  async function save() {
    if (busy) return
    if (!act) return setError(tr('Pick what you did.'))
    if (missing) return setError(missing)
    setBusy(true)
    setError(null)
    try {
      const body: Record<string, unknown> = { action_code: act.code, at: form.at }
      for (const k of ['symptom', 'work_done', 'outcome', 'measurement_unit', 'notes'] as const) if (form[k]) body[k] = form[k]
      if (act.checklist?.length) body.work_done = checklistText(act.checklist, ticked, form.work_done)
      if (form.measurement_value) body.measurement_value = Number(form.measurement_value.replace(',', '.'))
      if (form.consumable_id) body.consumable_id = Number(form.consumable_id)
      if (form.consumable_qty) body.consumable_qty = Number(form.consumable_qty.replace(',', '.'))
      const cost = toCents(form.cost)
      if (Number.isNaN(cost)) throw new Error(tr('Cost: enter an amount such as 25,00'))
      if (cost !== null) body.cost_cents = cost
      if (form.shop.trim()) body.shop = form.shop.trim()
      if (bikeLevel) {
        body.bike_id = bike
        await api.post('/maintenance/events', body, opId)
        return onDone(tr('{name} logged for {x}.', { name: act.name, x: bikes.data?.find((b) => b.id === bike)?.name ?? tr('the bike') }))
      }
      if (selected.length === 1) body.component_id = selected[0]
      else body.component_ids = selected
      const r = await api.post<{ status?: { name: string; action_code: string; status: Status }[][] }>('/maintenance/events', body, opId)
      // what the reminders of this job say now, from the backend's answer ("Hot wax chain: OK")
      const now = (r.status ?? []).flat().filter((x) => x.action_code === act.code)
      const after = [...new Set(now.map((x) => `${x.name}: ${STATUS_LABEL[x.status] ?? x.status}`))].slice(0, 2).join(' · ')
      onDone(trn('{name} logged for {n} part.', '{name} logged for {n} parts.', selected.length, { name: act.name }) + (after ? ` ${after}` : ''))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (bikes.loading || (componentId && comp.loading)) return <Loading />
  if (!componentId && !bikes.data?.length) return <p>{tr('Add a bike first (Bikes → Add bike).')}</p>

  const optional = act ? [act.fields.includes('symptom') && tr('symptom'), act.fields.includes('work_done') && tr('work done'), act.fields.includes('consumable') && tr('product used'), tr('notes'), !lube && tr('cost'), tr('shop')].filter(Boolean).join(' · ') : ''
  const chosen = actions.find((a) => a.code === action)
  return (
    <div className="form log-form">
      {componentId ? (
        !actionCode && <p className="muted small">
          {tr('Part:')} <strong>{comp.data?.label}</strong>
        </p>
      ) : (
        !bikeId && (
          <Field label={tr('Bike')}>
            <select value={bike ?? ''} onChange={(e) => (setBike(Number(e.target.value)), setAction(null), setDueParts(null), setChanging(true))}>
              {bikes.data!.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
        )
      )}
      {!changing && chosen ? (
        <div className="field log-chosen">
          <span className="field-label">{tr('What did you do?')}</span>
          <div className="log-chosen-row">
            <strong>{chosen.name}</strong>
            {dueParts && <span className="pill pill-warn">{tr('due now')}</span>}
            <button type="button" className="btn btn-small" onClick={() => setChanging(true)}>
              {tr('Change action')}
            </button>
          </div>
        </div>
      ) : (
        <div className="field log-pick">
          <span className="field-label">{tr('What did you do?')}</span>
          {detail.loading && <Loading />}
          {!detail.loading && due.length > 0 && (
            <>
              <span className="log-sub">{tr('Due now')}</span>
              <div className="chips">
                {due.map((d) => (
                  <button key={d.code} type="button" className={`chip chip-due ${d.code === action && dueParts ? 'chip-on' : ''}`} aria-pressed={d.code === action && !!dueParts} onClick={() => pick(d.code, d.parts)}>
                    {d.name}
                    {d.parts.length > 1 ? ` (${d.parts.length})` : ''}
                  </button>
                ))}
              </div>
            </>
          )}
          {!detail.loading && suggested.length > 0 && (
            <>
              <span className="log-sub">{due.length > 0 ? tr('Often') : tr('Suggested')}</span>
              <div className="chips">
                {suggested.map((a) => (
                  <button key={a.code} type="button" className={`chip ${a.code === action && !dueParts ? 'chip-on' : ''}`} aria-pressed={a.code === action && !dueParts} onClick={() => pick(a.code)}>
                    {shortName(a)}
                  </button>
                ))}
              </div>
            </>
          )}
          {!detail.loading && actions.length > suggested.length + due.length && (
            <button type="button" className="linklike small log-all-toggle" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
              {showAll ? tr('Fewer actions') : tr('All actions ({n})', { n: actions.length })}
            </button>
          )}
          {showAll && (
            <div className="log-all">
              <input type="search" aria-label={tr('Find an action')} placeholder={tr('Find an action, e.g. bleed')} value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
              {query.trim() ? (
                found.length ? (
                  <ul className="action-list">
                    {found.map((a) => (
                      <li key={a.code}>
                        <button type="button" className="linklike" onClick={() => pick(a.code)}>
                          {a.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="small muted">{tr('No action matches. Try a shorter word.')}</p>
                )
              ) : (
                KINDS.map(([kind, label]) => {
                  const list = actions.filter((a) => a.kind === kind)
                  if (!list.length) return null
                  return (
                    <details key={kind} className="action-group" data-kind={kind}>
                      <summary>
                        {label} <span className="muted small">{list.length}</span>
                      </summary>
                      <ul className="action-list">
                        {list.map((a) => (
                          <li key={a.code}>
                            <button type="button" className="linklike" onClick={() => pick(a.code)}>
                              {a.name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )
                })
              )}
            </div>
          )}
          {chosen && (
            <button type="button" className="linklike small" onClick={() => setChanging(false)}>
              {tr('Keep {action}', { action: chosen.name })}
            </button>
          )}
        </div>
      )}
      {bikeLevel && <p className="muted small">{tr('Logged for the whole bike.')}</p>}
      {act && !componentId && !bikeLevel && (
        <fieldset className="field">
          <legend className="field-label">{tr('On which installed parts?')}</legend>
          {candidates.length === 0 && <span className="muted">{tr('No installed part on this bike takes this action.')}</span>}
          <div className="pick-list">
            {candidates.map((c) => (
              <label key={c.component_id} className={`pick ${selected.includes(c.component_id) ? 'pick-on' : ''}`}>
                <input type="checkbox" checked={selected.includes(c.component_id)} onChange={(e) => setSelected(e.target.checked ? [...selected, c.component_id] : selected.filter((x) => x !== c.component_id))} />
                <span>
                  {detail.data ? c.label.replace(` (${detail.data.name})`, '') : c.label} <span className="muted small">· {c.type_name}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {act && (
        <>
          <Field label={tr('Date')} hint={tr('A date is enough; no time is invented.')}>
            <input type="date" value={form.at} max={today()} onChange={set('at')} required />
          </Field>
          {!!act.checklist?.length && (
            <Field label={tr('Checklist')} hint={tr('Tick what you did; it is saved with the entry. Each job keeps its own reminder on its part.')}>
              <ul className="checklist">
                {act.checklist.map((item) => (
                  <li key={item}>
                    <label>
                      <input type="checkbox" checked={ticked.includes(item)} onChange={(e) => setTicked(e.target.checked ? [...ticked, item] : ticked.filter((x) => x !== item))} />
                      {item}
                    </label>
                  </li>
                ))}
              </ul>
            </Field>
          )}
          {act.fields.includes('measurement') && (
            <div className="row">
              <Field
                label={needValue ? tr('Measurement') : tr('Measurement (optional)')}
                hint={
                  implied(act, form.measurement_value, form.measurement_unit) && !form.outcome
                    ? tr('Outcome will be: {toLowerCase}', { toLowerCase: codeText(implied(act, form.measurement_value, form.measurement_unit)) })
                    : !componentId && !bikeLevel && selected.length > 1
                      ? tr('The same value is saved for all {n} ticked parts; measure them one by one for different values.', { n: selected.length })
                      : act.limits_source ?? undefined
                }
              >
                <input inputMode="decimal" aria-label={tr('Measurement')} aria-invalid={valueBad || undefined} value={form.measurement_value} onChange={set('measurement_value')} placeholder={(0.5).toLocaleString(locale)} />
              </Field>
              <Field label={tr('Unit')}>
                <input value={form.measurement_unit} onChange={set('measurement_unit')} placeholder={act.unit ?? tr('% / mm')} />
              </Field>
            </div>
          )}
          {act.fields.includes('outcome') && (
            act.outcomes.length ? (
              // the result as buttons, always in view; an inspection must say how it went (Dirk 2026-12-07)
              <fieldset className="field log-outcome">
                <legend className="field-label">{needOutcome ? tr('Result') : tr('Result (optional)')}</legend>
                {/* one entry per part, all with the same result; different results = record them one by one */}
                {!componentId && !bikeLevel && selected.length > 1 && (
                  <p className="small muted log-same">{tr('This result is saved for all {n} ticked parts. If one of them looks different, untick it and record it on its own.', { n: selected.length })}</p>
                )}
                <div className="chips" role="radiogroup" aria-label={tr('Outcome')}>
                  {act.outcomes.map((o) => (
                    <button key={o} type="button" role="radio" aria-checked={form.outcome === o} className={`chip ${form.outcome === o ? 'chip-on' : ''}`} onClick={() => setForm({ ...form, outcome: form.outcome === o && !needOutcome ? '' : o })}>
                      {cap(codeText(o))}
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : (
              <Field label={tr('Outcome')}>
                <input value={form.outcome} onChange={set('outcome')} />
              </Field>
            )
          )}
          {open.length > 0 && (
            <div className="preview-box small">
              <strong>{tr('Open reminders for this job')}</strong>
              <ul>
                {open.map((t) => (
                  <li key={t.rule_code}>
                    {t.name}: {STATUS_LABEL[t.status] ?? t.status}
                    {t.used_km != null && t.interval_km ? ` · ${tr('{used} of {interval}', { used: Math.round(t.used_km).toLocaleString(), interval: `${t.interval_km.toLocaleString()} km` })}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <details className="log-more">
            <summary>
              {tr('More details')} <span className="muted small">{optional}</span>
            </summary>
            {act.fields.includes('symptom') && (
              <Field label={tr('Symptom')}>
                <input value={form.symptom} onChange={set('symptom')} placeholder={tr('e.g. spongy lever')} />
              </Field>
            )}
            {act.fields.includes('work_done') && (
              <Field label={tr('Work done')}>
                <input value={form.work_done} onChange={set('work_done')} placeholder={tr('e.g. lever bleed, 5 ml oil')} />
              </Field>
            )}
            {act.fields.includes('consumable') && (
              <div className="row">
                <Field
                  label={tr('Product used (optional)')}
                  hint={
                    <>
                      {tr('Your wax, lube and other supplies are kept under')} <Link to="/inventory?tab=consumables">{tr('Inventory → Consumables')}</Link> {tr('(add one there with Add → Consumable).')}
                    </>
                  }
                >
                  <select aria-label={tr('Product used')} value={form.consumable_id} onChange={set('consumable_id')}>
                    <option value="">—</option>
                    {consumables.data?.filter((c) => !lube || ['WAX', 'LUBE', 'OTHER'].includes(c.kind)).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
                {!lube && (
                  <Field label={tr('Amount')}>
                    <input inputMode="decimal" value={form.consumable_qty} onChange={set('consumable_qty')} placeholder="unknown" />
                  </Field>
                )}
              </div>
            )}
            <div className="row">
              <Field label={tr('Notes (optional)')}>
                <input value={form.notes} onChange={set('notes')} />
              </Field>
              {!lube && (
                <Field label={tr('Cost (optional)')} hint={tr('Shop fee or service price; supplies from stock are counted separately.')}>
                  <input inputMode="decimal" value={form.cost} onChange={set('cost')} placeholder="€" />
                </Field>
              )}
            </div>
            <div className="row">
              <ShopPicker
                value={form.shop}
                onChange={(v) => setForm({ ...form, shop: v })}
                label={tr('Done by a bike shop (optional)')}
                hint={
                  <>
                    {tr('Pick a shop or "New shop…". Rename, merge or hide shops under')} <Link to="/settings/workshop">{tr('Settings → Workshop and inventory')}</Link>.
                  </>
                }
              />
            </div>
          </details>
        </>
      )}
      {act && missing && <p className="small muted log-missing">{missing}</p>}
      <FormError error={error} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy || !!missing} onClick={save}>
          {busy ? tr('Saving…') : act ? saveLabel(act) : tr('Save')}
        </button>
      </div>
    </div>
  )
}
