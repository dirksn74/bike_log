// Settings → Maintenance rules: one place for every reminder's default (Dirk 2026-11-02: "a place where we can
// administer that. like how long hot wax lasts, how long liquid wax lasts, how long i can go without charging").
// Each value applies to all parts of that type; a part (or bike) with its own value keeps it. Phase 6
// (decision 3, DECISIONS 169): each rule shows Bike Log's default, your default, the parts and bikes with
// their own value and how many follow the default; "Restore Bike Log default" only fills the form.
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../context'
import { useApi, useIsPhone } from '../hooks'
import type { Rule, RuleValues, TypeRule } from '../types'
import FilterBar from './FilterBar'
import { Card, ErrorBox, Field, FormError, Loading, Sheet, Tag } from './ui'
import { Icon } from './ui/Icon'
import { tr, trn, locale, lc } from '../i18n'

type IntervalRule = TypeRule

const CHARGING = ['BATTERY_CHARGE', 'POWER_CHARGE', 'COIN_CELL_REPLACE']
const FIRST = [tr('Chain and waxing'), tr('Charging and batteries'), tr('Brakes')]

const n = (v: number | null | undefined) => (v == null ? '' : v.toLocaleString(locale))

function describeRule(r: RuleValues | Rule): string {
  if (r.trigger === 'CYCLE_WINDOW') return tr('once per hot-wax cycle, {n}–{n2} km after the hot wax', { n: n(r.window_min_km), n2: n(r.window_max_km) })
  if (r.trigger === 'PARENT_COUNT') return tr('replace after it has been on {interval_count} chains', { interval_count: r.interval_count })
  if (r.trigger === 'LIFETIME') return tr('replace at {n} km in total (its own km on every wheel and bike)', { n: n(r.interval_km) }) + (r.warn_km ? tr(' · reminds you {join} before', { join: `${n(r.warn_km)} km` }) : '')
  if (r.trigger === 'ONCE_AFTER_INSTALL') return tr('once after fitting{x}', { x: r.window_max_km ? tr(' (within {n} km)', { n: n(r.window_max_km) }) : '' })
  const every = [r.interval_km && `${n(r.interval_km)} km`, r.interval_hours && tr('{n} h of riding', { n: n(r.interval_hours) }), r.interval_months && tr('{n} months', { n: r.interval_months })].filter(Boolean)
  let t = every.length ? tr('every {items}', { items: every.join(tr(' or ')) }) + (every.length > 1 ? tr(', whichever comes first') : '') : tr('no interval set')
  if (r.after_top_up_km) t += tr('; after a liquid wax top-up: {n} km later', { n: n(r.after_top_up_km) })
  const warn = [r.interval_km && r.warn_km && `${n(r.warn_km)} km`, r.interval_hours && r.warn_hours && `${n(r.warn_hours)} h`, r.interval_months && r.warn_days && tr('{n} days', { n: r.warn_days })].filter(Boolean)
  if (warn.length) t += tr(' · reminds you {join} before', { join: warn.join(' / ') })
  return t
}

const KEYS: (keyof RuleValues)[] = ['interval_km', 'interval_months', 'interval_hours', 'interval_count', 'window_min_km', 'window_max_km', 'after_top_up_km', 'warn_km', 'warn_days', 'warn_hours', 'active']
/** your default differs from what Bike Log started with */
function changedFromOriginal(r: IntervalRule): boolean {
  if (!r.original) return false
  return KEYS.some((k) => (r.original![k] ?? null) !== ((r as unknown as Record<string, unknown>)[k] ?? null))
}

type Show = 'all' | 'changed' | 'own' | 'off'

export default function ServiceIntervals() {
  const { meta, toast } = useApp()
  const phone = useIsPhone()
  const rules = useApi<IntervalRule[]>('/rules')
  const [edit, setEdit] = useState<IntervalRule | null>(null)
  const [q, setQ] = useState('')
  const [show, setShow] = useState<Show>('all')
  const [opened, setOpened] = useState<Set<string>>(() => new Set())   // groups you opened stay open
  const typeOf = (c: string | null) => meta.component_types.find((t) => t.code === c)
  const typeName = (r: IntervalRule) => (r.component_type === 'BIKE' ? tr('whole bike') : lc(typeOf(r.component_type)?.name) ?? r.component_type ?? '')
  const group = (r: IntervalRule) =>
    r.component_type === 'CHAIN' ? tr('Chain and waxing')
      : CHARGING.includes(r.action_code) ? tr('Charging and batteries')
        : r.component_type === 'BIKE' ? tr('Whole bike')
          : typeOf(r.component_type)?.category ?? tr('Other')
  const all = useMemo(() => rules.data ?? [], [rules.data])
  const count = (k: Show) => all.filter((r) => matches(r, k)).length
  const needle = q.trim().toLowerCase()
  const shown = all.filter((r) => matches(r, show) && (!needle || `${r.name} ${typeName(r)} ${group(r)}`.toLowerCase().includes(needle)))
  const groups = new Map<string, IntervalRule[]>()
  for (const r of shown) groups.set(group(r), [...(groups.get(group(r)) ?? []), r])
  const order = [...groups.keys()].sort((a, b) => {
    const rank = (g: string) => (FIRST.includes(g) ? FIRST.indexOf(g) : g === tr('Whole bike') ? 99 : 10)
    return rank(a) - rank(b) || a.localeCompare(b)
  })
  const filtering = !!needle || show !== 'all'
  return (
    <div id="intervals" className="span-2">
      <Card title={tr('Service intervals')} className="span-2">
        <p className="small card-intro">
          {tr('How long things last before a reminder comes up. A value here is the default for all parts of that type; a part or bike with its own value (set on its page under Rules) keeps it.')}
        </p>
        <div className="inv-tools">
          <label className="inv-search">
            <Icon name="search" size={18} />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Find a rule, e.g. wax')} aria-label={tr('Find a rule, e.g. wax')} />
          </label>
          <FilterBar
            compact={phone}
            groups={[
              {
                id: 'show',
                label: tr('Show'),
                value: show,
                onChange: (k) => setShow(k as Show),
                options: [
                  { key: 'all', label: tr('All rules'), count: count('all') },
                  { key: 'changed', label: tr('Changed by you'), count: count('changed') },
                  { key: 'own', label: tr('With own values'), count: count('own') },
                  { key: 'off', label: tr('Switched off'), count: count('off') },
                ],
              },
            ]}
          />
        </div>
        {rules.loading && !rules.data && <Loading />}
        {rules.error && <ErrorBox error={rules.error} onRetry={rules.reload} />}
        {rules.data && shown.length === 0 && <p className="muted">{tr('No rule matches.')}</p>}
        {order.map((g) => (
          <details
            key={g}
            className="interval-group"
            open={filtering || opened.has(g)}
            onToggle={(e) => {
              const isOpen = (e.currentTarget as HTMLDetailsElement).open
              if (filtering || isOpen === opened.has(g)) return
              setOpened((o) => {
                const n = new Set(o)
                if (isOpen) n.add(g)
                else n.delete(g)
                return n
              })
            }}
          >
            <summary>
              {g} <span className="muted small">({groups.get(g)!.length})</span>
            </summary>
            <ul className="list">
              {groups.get(g)!.map((r) => (
                <RuleRow key={r.id} r={r} typeName={typeName(r)} onEdit={() => setEdit(r)} />
              ))}
            </ul>
          </details>
        ))}
      </Card>
      {edit && (
        <Sheet title={tr('{name}: default for every {x}', { name: edit.name, x: edit.component_type === 'BIKE' ? tr('bike') : lc(typeOf(edit.component_type)?.name) })} onClose={() => setEdit(null)}>
          <IntervalForm
            rule={edit}
            onDone={() => {
              toast(tr('{name}: saved.', { name: edit.name }))
              setEdit(null)
              rules.reload()
            }}
          />
        </Sheet>
      )}
    </div>
  )
}

function matches(r: IntervalRule, k: Show): boolean {
  if (k === 'changed') return changedFromOriginal(r) || !r.original
  if (k === 'own') return (r.overrides?.length ?? 0) > 0
  if (k === 'off') return !r.active
  return true
}

function RuleRow({ r, typeName, onEdit }: { r: IntervalRule; typeName: string; onEdit: () => void }) {
  const changed = changedFromOriginal(r)
  const own = r.overrides ?? []
  return (
    <li data-rule={r.rule_code} className="rule-row">
      <span className="rule-main">
        <strong>{r.name}</strong>
        <span className="muted small"> · {typeName}</span>
        {changed && <Tag tone="info">{tr('Your default')}</Tag>}
        {!r.original && <Tag tone="info">{tr('Your rule')}</Tag>}
        <br />
        <span className="small">{r.active ? describeRule(r) : tr('switched off')}</span>
        {changed && r.original && (
          <span className="small muted rule-original">
            <br />
            {tr('Bike Log default: {x}', { x: r.original.active ? describeRule(r.original) : tr('switched off') })}
          </span>
        )}
        <span className="small muted rule-effective">
          <br />
          {r.component_type === 'BIKE'
            ? trn('Applies to {n} bike', 'Applies to {n} bikes', r.uses_default ?? 0)
            : trn('Applies to {n} part in use', 'Applies to {n} parts in use', r.uses_default ?? 0)}
        </span>
        {own.length > 0 && (
          <details className="rule-own">
            <summary className="small">{trn('{n} part or bike with its own value', '{n} parts or bikes with their own value', own.length)}</summary>
            <ul className="small">
              {own.map((o) => (
                <li key={o.id}>
                  <Link to={o.scope === 'BIKE' ? `/bikes/${o.bike_id}` : `/inventory/${o.component_id}`}>{o.target_name ?? '?'}</Link>
                  {o.retired && <span className="muted"> ({tr('out of use')})</span>}: {o.active ? describeRule(o) : tr('switched off')}
                </li>
              ))}
            </ul>
          </details>
        )}
        {r.notes && <span className="small muted interval-note"><br />{r.notes}</span>}
      </span>
      <button className="btn btn-small" onClick={onEdit} aria-label={tr('Edit {name} ({component_type})', { name: r.name, component_type: r.component_type })}>
        {tr('Edit')}
      </button>
    </li>
  )
}

function IntervalForm({ rule, onDone }: { rule: IntervalRule; onDone: () => void }) {
  const s = (v: number | null | undefined) => (v == null ? '' : String(v))
  const fill = (r: RuleValues) => ({
    interval_km: s(r.interval_km), interval_hours: s(r.interval_hours), interval_months: s(r.interval_months),
    warn_km: s(r.warn_km), warn_hours: s(r.warn_hours), warn_days: s(r.warn_days),
    window_min_km: s(r.window_min_km), window_max_km: s(r.window_max_km), interval_count: s(r.interval_count),
    after_top_up_km: s(r.after_top_up_km), active: r.active,
  })
  const [f, setF] = useState(() => fill(rule))
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const original = rule.original ? fill(rule.original) : null
  const isOriginal = !!original && JSON.stringify(original) === JSON.stringify(f)
  const own = rule.overrides?.length ?? 0
  const num = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')))
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  async function save() {
    setErr(null)
    const body: Record<string, unknown> = { active: f.active }
    if (rule.trigger === 'INTERVAL')
      Object.assign(body, {
        interval_km: num(f.interval_km), interval_hours: num(f.interval_hours), interval_months: num(f.interval_months),
        warn_km: num(f.warn_km), warn_hours: num(f.warn_hours), warn_days: num(f.warn_days),
        ...(rule.action_code === 'WAX_HOT' ? { after_top_up_km: num(f.after_top_up_km) } : {}),
      })
    else if (rule.trigger === 'PARENT_COUNT') Object.assign(body, { interval_count: num(f.interval_count) })
    else if (rule.trigger === 'LIFETIME') Object.assign(body, { interval_km: num(f.interval_km), warn_km: num(f.warn_km) })
    else Object.assign(body, { window_min_km: num(f.window_min_km), window_max_km: num(f.window_max_km), warn_km: num(f.warn_km) })
    setBusy(true)
    try {
      await api.patch(`/rules/${rule.id}`, body)
      onDone()
    } catch (e) {
      setErr((e as Error).message)       // what was typed stays
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      {rule.notes && <p className="small muted">{rule.notes}</p>}
      {rule.original && (
        <p className="small rule-original-line">
          <span className="muted">{tr('Bike Log default:')}</span> {rule.original.active ? describeRule(rule.original) : tr('switched off')}{' '}
          {!isOriginal && (
            <button type="button" className="btn btn-ghost btn-small" onClick={() => original && setF(original)}>
              {tr('Restore Bike Log default')}
            </button>
          )}
        </p>
      )}
      {rule.trigger === 'INTERVAL' && (
        <>
          <div className="row">
            <Field label={tr('Every … km')}><input inputMode="decimal" value={f.interval_km} onChange={set('interval_km')} /></Field>
            <Field label={tr('or every … hours of riding')}><input inputMode="decimal" aria-label={tr('Every … hours of riding')} value={f.interval_hours} onChange={set('interval_hours')} /></Field>
            <Field label={tr('or every … months')}><input inputMode="numeric" value={f.interval_months} onChange={set('interval_months')} /></Field>
          </div>
          {rule.action_code === 'WAX_HOT' && (
            <Field label={tr('After a liquid wax top-up: hot wax … km later')} hint={tr('e.g. 200: a top-up at 70 km moves the hot wax to 270 km. Empty: top-ups do not move it.')}>
              <input inputMode="decimal" aria-label={tr('Hot wax km after a top-up')} value={f.after_top_up_km} onChange={set('after_top_up_km')} />
            </Field>
          )}
          <div className="row">
            <Field label={tr('Remind … km before')}><input inputMode="decimal" value={f.warn_km} onChange={set('warn_km')} /></Field>
            <Field label={tr('… hours before')}><input inputMode="decimal" aria-label={tr('Remind … hours before')} value={f.warn_hours} onChange={set('warn_hours')} /></Field>
            <Field label={tr('… days before')}><input inputMode="numeric" aria-label={tr('Remind … days before')} value={f.warn_days} onChange={set('warn_days')} /></Field>
          </div>
        </>
      )}
      {rule.trigger === 'LIFETIME' && (
        <div className="row">
          <Field label={tr('Replace at … km in total')} hint={tr("The part's own km on every wheel and bike, km from before included. Logging work does not reset it; a new part starts at 0.")}><input inputMode="decimal" value={f.interval_km} onChange={set('interval_km')} /></Field>
          <Field label={tr('Remind … km before')}><input inputMode="decimal" value={f.warn_km} onChange={set('warn_km')} /></Field>
        </div>
      )}
      {rule.trigger === 'PARENT_COUNT' && (
        <Field label={tr('Replace after it has been on … parts')}><input inputMode="numeric" value={f.interval_count} onChange={set('interval_count')} /></Field>
      )}
      {(rule.trigger === 'CYCLE_WINDOW' || rule.trigger === 'ONCE_AFTER_INSTALL') && (
        <div className="row">
          {rule.trigger === 'CYCLE_WINDOW' && <Field label={tr('From … km after the hot wax')}><input inputMode="decimal" value={f.window_min_km} onChange={set('window_min_km')} /></Field>}
          <Field label={rule.trigger === 'CYCLE_WINDOW' ? tr('to … km after the hot wax') : tr('Within … km after fitting')}><input inputMode="decimal" value={f.window_max_km} onChange={set('window_max_km')} /></Field>
        </div>
      )}
      <label className="check">
        <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> {tr('Reminder on')}
      </label>
      {own > 0 && <p className="small muted">{trn('{n} part or bike with its own value keeps it.', '{n} parts or bikes with their own value keep it.', own)}</p>}
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy} onClick={save}>{tr('Save default rule')}</button>
      </div>
    </div>
  )
}
