// Printable to-do list (Dirk 2026-12-06; Phase 6 print layout P01–P03, DECISIONS 170): everything that is
// open, on A4 paper in black and white, with a box to tick and a field to write in. Same data as Home (one
// /overview call): nothing new is stored and the reminder logic stays in Python. The browser prints it (or
// saves it as PDF); print.css hides the app around it and adds the running header and page numbers.
//
// * Safety-critical inspections come first, for every bike in the scope. The filters cannot hide them,
//   and they are not repeated in the bike sections.
// * Each bike is a table: its header row repeats on a new page as "Bike (continued)"; a row never splits.
// * Checks without enough history are not printed (they have no due date), but their number is.
import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useCrumb } from '../crumbs'
import { useApp } from '../context'
import { ErrorBox, Loading } from '../components/ui'
import { isSafety, safetyText, urgency } from '../components/taskText'
import { STATUS_LABEL, datesIn, km, today, when } from '../format'
import { useApi } from '../hooks'
import type { Bike, RideIncident, ShoppingItem, ShoppingListItem, Task } from '../types'
import { locale, tr, trn, unitWord } from '../i18n'

interface Overview {
  bikes: Bike[]
  queue: Task[]
  safety_note: string
  shopping_list: ShoppingItem[]
  shopping_items?: ShoppingListItem[]
  open_incidents: RideIncident[]
}

const NOW = ['OVERDUE', 'DUE', 'ATTENTION']

/** one printed row: tick box, what to do, and a field to write in */
function Row({ word, title, sub, why, field }: { word: string; title: ReactNode; sub?: ReactNode; why?: ReactNode; field: string }) {
  return (
    <tr className="todo-row">
      <td className="todo-tick">
        <span className="todo-box" aria-hidden />
      </td>
      <td className="todo-what">
        <div>
          <span className="todo-word">{word}</span> <strong>{title}</strong>
          {sub && <> · {sub}</>}
        </div>
        {why && <div className="todo-why">{why}</div>}
      </td>
      <td className="todo-field">
        <span className="todo-field-label">{field}</span>
        <span className="todo-field-line" />
        <span className="todo-field-line" />
      </td>
    </tr>
  )
}

/** a block that repeats its header on a new page ("… (continued)") */
function Block({ title, right, className = '', children }: { title: string; right?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`todo-block ${className}`}>
      <h2 className="todo-block-title">
        <span>{title}</span>
        {right && <span className="todo-block-right">{right}</span>}
      </h2>
      <table className="todo-table">
        <thead>
          <tr>
            <th colSpan={3}>{tr('{name} (continued)', { name: title })}</th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </section>
  )
}

function Group({ title }: { title: string }) {
  return (
    <tr className="todo-group">
      <th colSpan={3}>{title}</th>
    </tr>
  )
}

export default function TodoPrintPage() {
  useCrumb('/todo', tr('Print to-do list'))
  const { meta } = useApp()
  const { data, error, loading, reload } = useApi<Overview>('/overview')
  const [params, setParams] = useSearchParams()
  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value === null) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }
  if (loading && !data) return <Loading what={tr('Loading open tasks')} />
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />
  if (!data) return null

  const bikeId = params.get('bike') ? Number(params.get('bike')) : null
  const withSoon = params.get('soon') !== '0'
  const withIncidents = params.get('incidents') !== '0'
  const withShopping = params.get('shopping') !== '0' && bikeId === null
  const bikes = data.bikes.filter((b) => bikeId === null || b.id === bikeId)
  const inScope = (t: Task) => bikeId === null || t.bike_id === bikeId
  const action = (code: string) => meta.actions.find((a) => a.code === code)
  const field = (t: Task) => {
    const a = action(t.action_code)
    if (a?.unit) return tr('Measured ({unit})', { unit: a.unit })
    if (a?.outcomes?.length || isSafety(t)) return tr('Result')
    return tr('Done on')
  }
  const word = (t: Task) => (isSafety(t) ? tr('check') : (urgency(t)?.text ?? STATUS_LABEL[t.status] ?? t.status))

  // safety first, whatever the filters say, and only there
  const safety = data.queue.filter((t) => inScope(t) && isSafety(t))
  const unknown = data.queue.filter((t) => inScope(t) && t.status === 'INSUFFICIENT_INFO').length
  const groups = bikes.map((b) => {
    const tasks = data.queue.filter((t) => t.bike_id === b.id && !isSafety(t))
    return {
      bike: b,
      now: tasks.filter((t) => NOW.includes(t.status)),
      soon: withSoon ? tasks.filter((t) => t.status === 'DUE_SOON') : [],
      incidents: withIncidents ? data.open_incidents.filter((r) => r.bike_id === b.id) : [],
    }
  })
  // incidents not tied to a bike (or to a retired one) still belong on the full list
  const shown = new Set(bikes.map((b) => b.id))
  const otherIncidents = withIncidents && bikeId === null ? data.open_incidents.filter((r) => r.bike_id === null || !shown.has(r.bike_id)) : []
  const shopping = withShopping ? data.shopping_list : []
  const own = withShopping ? (data.shopping_items ?? []).filter((i) => i.status !== 'PURCHASED') : []
  const filled = groups.filter((g) => g.now.length + g.soon.length + g.incidents.length > 0)
  const toDo = safety.length + filled.reduce((n, g) => n + g.now.length + g.soon.length + g.incidents.length, 0) + otherIncidents.length
  const toBuy = shopping.length + own.length
  const scope = bikeId === null ? tr('All bikes') : (bikes[0]?.name ?? '')
  const printed = tr('printed {date}', { date: when(today()) })
  const bikeName = (id: number | null) => data.bikes.find((b) => b.id === id)?.name ?? ''

  const incidentRow = (r: RideIncident, showBike: boolean) => {
    const parts = r.affected.filter((a) => !a.repair).map((a) => a.label)
    return (
      <Row
        key={r.group}
        word={tr('open')}
        title={r.label}
        sub={showBike && r.bike ? r.bike : undefined}
        why={[when(r.on), datesIn(r.ride_label), r.text, parts.length ? tr('Still to fix: {parts}', { parts: parts.join(', ') }) : ''].filter(Boolean).join(' · ')}
        field={tr('Done on')}
      />
    )
  }
  const taskRow = (t: Task, showBike = false) => (
    <Row
      key={`${t.component_id ?? 'bike'}-${t.rule_code}-${t.bike_id}`}
      word={word(t)}
      title={t.name}
      sub={[t.component ?? tr('whole bike'), showBike ? (t.bike ?? bikeName(t.bike_id ?? null)) : ''].filter(Boolean).join(' · ')}
      why={
        <>
          {isSafety(t) ? `${safetyText(t)}. ` : ''}
          {datesIn(t.explanation)}
          {t.forecast && !['DUE', 'OVERDUE'].includes(t.status) && !isSafety(t) ? ` ${datesIn(t.forecast.text)}` : ''}
        </>
      }
      field={field(t)}
    />
  )

  // running header and page numbers on every printed page, in the app's language (CSS page margin boxes)
  const q = (t: string) => JSON.stringify(t)
  const [pageWord, ofWord] = tr('Page {n} of {total}').split(/\{n\}|\{total\}/)
  const pageCss = `@media print { @page { size: A4; margin: 17mm 15mm 16mm;
    @top-left { content: ${q(`${tr('Bike Log')} · ${tr('To-do list')} · ${scope}`)}; font: 8.5pt sans-serif; }
    @top-right { content: ${q(printed)}; font: 8.5pt sans-serif; }
    @bottom-right { content: ${q(pageWord)} counter(page) ${q(ofWord ?? ' / ')} counter(pages); font: 8.5pt sans-serif; } } }`
  return (
    <div className="todo-page">
      <style>{pageCss}</style>
      <div className="todo-controls no-print">
        <strong>{tr('Print preview (A4)')}</strong>
        <label>
          {tr('Bike')}{' '}
          <select value={bikeId ?? ''} onChange={(e) => set('bike', e.target.value || null)}>
            <option value="">{tr('All bikes')}</option>
            {data.bikes.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={withSoon} onChange={(e) => set('soon', e.target.checked ? null : '0')} /> {tr('Coming up soon')}
        </label>
        <label>
          <input type="checkbox" checked={withIncidents} onChange={(e) => set('incidents', e.target.checked ? null : '0')} /> {tr('Open incidents')}
        </label>
        <label title={bikeId !== null ? tr('The shopping list is not per bike; it is on the list for all bikes.') : undefined}>
          <input type="checkbox" checked={withShopping} disabled={bikeId !== null} onChange={(e) => set('shopping', e.target.checked ? null : '0')} /> {tr('Shopping list')}
        </label>
        <button className="btn btn-primary" onClick={() => window.print()}>
          {tr('Print')}
        </button>
        <Link to="/">{tr('Back to overview')}</Link>
        <p className="small muted">
          {tr('Safety-critical inspections are always printed.')} {tr('Print opens your browser\'s print window; choose "Save as PDF" there for a file.')}
        </p>
      </div>

      <article className="todo-sheet" data-scope={scope} data-printed={printed}>
        <header className="todo-head">
          <div>
            <h1>{tr('To-do list')}</h1>
            <div>
              {scope} · {printed}
            </div>
          </div>
          <div className="todo-head-count">
            {trn('{n} to do', '{n} to do', toDo)}
            {withShopping && <> · {trn('{n} to buy', '{n} to buy', toBuy)}</>}
          </div>
        </header>
        {toDo + toBuy === 0 && (
          <p className="todo-empty">
            <strong>{tr('Nothing open right now.')}</strong>{' '}
            {withShopping ? tr('No reminder is due, no incident is open and nothing is on the shopping list.') : tr('No reminder is due and no incident is open.')}
          </p>
        )}
        {unknown > 0 && (
          <p className="todo-unknown">
            {trn(
              '{n} check has no history yet, so it has no due date and is not listed. Record a first entry on the part’s page.',
              '{n} checks have no history yet, so they have no due date and are not listed. Record a first entry on the part’s page.',
              unknown,
            )}
          </p>
        )}
        {safety.length > 0 && (
          <Block title={tr('Safety-critical inspections')} className="todo-safety">
            {safety.map((t) => taskRow(t, true))}
          </Block>
        )}
        {filled.map((g) => (
          <Block key={g.bike.id} title={g.bike.name} right={km(g.bike.usage.total_km, 0)}>
            {g.now.length > 0 && <Group title={tr('Due now')} />}
            {g.now.map((t) => taskRow(t))}
            {g.soon.length > 0 && <Group title={tr('Coming up soon')} />}
            {g.soon.map((t) => taskRow(t))}
            {g.incidents.length > 0 && <Group title={tr('Open incidents')} />}
            {g.incidents.map((r) => incidentRow(r, false))}
          </Block>
        ))}
        {otherIncidents.length > 0 && (
          <Block title={tr('Other')}>
            <Group title={tr('Open incidents')} />
            {otherIncidents.map((r) => incidentRow(r, true))}
          </Block>
        )}
        {toBuy > 0 && (
          <Block title={tr('Shopping list')}>
            {shopping.map((s) => (
              <Row
                key={`${s.source ?? ''}${s.consumable_id ?? s.product_id ?? s.component_type}`}
                word={tr('buy')}
                title={`${s.suggested_qty.toLocaleString(locale)} ${unitWord(s.unit, s.suggested_qty)}`}
                sub={s.name}
                why={tr('{available} at home, keep at least {min}', { available: s.available.toLocaleString(locale), min: s.min_stock.toLocaleString(locale) })}
                field={tr('Bought')}
              />
            ))}
            {own.map((i) => (
              <Row
                key={`i${i.id}`}
                word={i.status === 'ORDERED' ? tr('ordered') : tr('buy')}
                title={i.description}
                sub={`${i.qty.toLocaleString(locale)}× · ${tr('your item')}`}
                why={[i.status === 'ORDERED' && i.ordered_on ? tr('ordered on {date}', { date: when(i.ordered_on) }) : '', i.notes ?? ''].filter(Boolean).join(' · ') || undefined}
                field={i.status === 'ORDERED' ? tr('Received') : tr('Bought')}
              />
            ))}
          </Block>
        )}
        <section className="todo-notes">
          <span className="todo-field-label">{tr('Notes')}</span>
        </section>
        <p className="todo-footnote">{data.safety_note}</p>
      </article>
    </div>
  )
}
