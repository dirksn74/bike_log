import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, newOpId } from '../api'
import { useApp } from '../context'
import { toCents, today } from '../format'
import { useApi } from '../hooks'
import type { ActionDef, Bike, SetupRow, Status, Task } from '../types'
import { STATUS_LABEL } from '../format'
import ShopPicker from './ShopPicker'
import { Field, FormError, Loading } from './ui'
import { tr, codeText, trn, lc } from '../i18n'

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
  const comp = useApi<{ id: number; label: string; component_type: string; location: { bike_id?: number | null }; service_status: Task[] }>(componentId ? `/components/${componentId}` : null)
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

  useEffect(() => {
    // preselect every installed part the action applies to (e.g. both tires for "top up sealant"), or only the
    // parts it is due on when picked from "Due now"
    setTicked([])
    if (act && !componentId) setSelected(dueParts ?? setup.filter((s) => applies(act, s.component_type) && !act.targets.includes('*')).map((s) => s.component_id))
  }, [action, dueParts]) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (code: string, parts: number[] | null = null) => {
    setDueParts(parts)
    setAction(code)
  }
  // the part's open reminders for this job, as the backend computed them
  const open = componentId && act ? (comp.data?.service_status ?? []).filter((t) => t.action_code === act.code && t.status !== 'OK') : []

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  async function save() {
    if (busy) return
    if (!act) return setError(tr('Pick what you did.'))
    if (!bikeLevel && !selected.length) return setError(tr('Pick at least one part.'))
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
            <select value={bike ?? ''} onChange={(e) => setBike(Number(e.target.value))}>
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
        <p className="log-chosen">
          <strong>{chosen.name}</strong>{' '}
          <button type="button" className="linklike small" onClick={() => setChanging(true)}>
            {tr('Something else')}
          </button>
        </p>
      ) : (
        <div className="field">
          <span className="field-label">{tr('What did you do?')}</span>
          {detail.loading && <Loading />}
          {due.length > 0 && (
            <>
              <span className="log-sub">{tr('Due now')}</span>
              <div className="chips">
                {due.map((d) => (
                  <button key={d.code} type="button" className={`chip ${d.code === action && dueParts ? 'chip-on' : ''}`} aria-pressed={d.code === action && !!dueParts} onClick={() => pick(d.code, d.parts)}>
                    {d.name}
                    {d.parts.length > 1 ? ` (${d.parts.length})` : ''}
                  </button>
                ))}
              </div>
              <span className="log-sub">{tr('Often')}</span>
            </>
          )}
          <div className="chips">
            {actions.filter((a) => a.quick || (a.code === action && !dueParts) || componentId).map((a) => (
              <button key={a.code} type="button" className={`chip ${a.code === action && !dueParts ? 'chip-on' : ''}`} aria-pressed={a.code === action && !dueParts} onClick={() => pick(a.code)}>
                {a.name}
              </button>
            ))}
          </div>
          {!componentId && (
            <select className="mt" aria-label={tr('More actions…')} value={action ?? ''} onChange={(e) => (e.target.value ? pick(e.target.value) : setAction(null))}>
              <option value="">{tr('More actions…')}</option>
              {actions.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.name}
                </option>
              ))}
            </select>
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
                  {c.label} <span className="muted small">· {c.type_name}</span>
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
                label={tr('Measurement')}
                hint={
                  implied(act, form.measurement_value, form.measurement_unit) && !form.outcome
                    ? tr('Outcome will be: {toLowerCase}', { toLowerCase: implied(act, form.measurement_value, form.measurement_unit)!.replace(/_/g, ' ').toLowerCase() })
                    : act.limits_source ?? undefined
                }
              >
                <input inputMode="decimal" aria-label={tr('Measurement')} value={form.measurement_value} onChange={set('measurement_value')} placeholder="0.3" />
              </Field>
              <Field label={tr('Unit')}>
                <input value={form.measurement_unit} onChange={set('measurement_unit')} placeholder={act.unit ?? tr('% / mm')} />
              </Field>
            </div>
          )}
          {act.fields.includes('outcome') && (
            <Field label={tr('Outcome')}>
              {act.outcomes.length ? (
                <select value={form.outcome} onChange={set('outcome')}>
                  <option value="">—</option>
                  {act.outcomes.map((o) => (
                    <option key={o} value={o}>
                      {codeText(o)}
                    </option>
                  ))}
                </select>
              ) : (
                <input value={form.outcome} onChange={set('outcome')} />
              )}
            </Field>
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
                      {tr('Your wax, lube and other supplies are kept under')} <Link to="/inventory?tab=supplies">{tr('Inventory → Supplies')}</Link> {tr('(add one there with Add supply).')}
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
                    {tr('Pick a shop or "New shop…". Rename, merge or hide shops under')} <Link to="/settings">{tr('Settings → Lists')}</Link>.
                  </>
                }
              />
            </div>
          </details>
        </>
      )}
      <FormError error={error} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy || !act || (!bikeLevel && !selected.length)} onClick={save}>
          {busy ? tr('Saving…') : act ? tr('Save {action}', { action: lc(act.name) }) : tr('Save')}
        </button>
      </div>
    </div>
  )
}
