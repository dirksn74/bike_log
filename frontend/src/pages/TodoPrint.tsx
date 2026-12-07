// Printable to-do list (Dirk 2026-12-06): everything that is open, on paper, with boxes to tick by hand.
// Same data as Overview → Upcoming tasks (one /overview call), so nothing new is stored and the reminder
// logic stays in Python. The browser prints it (or saves it as PDF); the print CSS hides the app around it.
import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useCrumb } from '../crumbs'
import { ErrorBox, Loading } from '../components/ui'
import { STATUS_LABEL, datesIn, today, when } from '../format'
import { useApi } from '../hooks'
import type { Bike, RideIncident, ShoppingItem, ShoppingListItem, Task } from '../types'
import { locale, tr, trn } from '../i18n'

interface Overview {
  bikes: Bike[]
  queue: Task[]
  safety_note: string
  shopping_list: ShoppingItem[]
  shopping_items?: ShoppingListItem[]
  open_incidents: RideIncident[]
}

const NOW = ['OVERDUE', 'DUE', 'ATTENTION']

function Box() {
  return <span className="todo-box" aria-hidden />
}

function TaskRow({ t }: { t: Task }) {
  return (
    <li className="todo-item">
      <Box />
      <div>
        <div>
          <span className={`todo-status st-${t.status.toLowerCase()}`}>{STATUS_LABEL[t.status] ?? t.status}</span> <strong>{t.name}</strong>
          {' · '}
          {t.component ?? tr('(whole bike)')}
        </div>
        <div className="todo-why">{datesIn(t.explanation)}</div>
        {t.forecast && !['DUE', 'OVERDUE'].includes(t.status) && <div className="todo-why">{datesIn(t.forecast.text)}</div>}
      </div>
    </li>
  )
}

function IncidentRow({ r, showBike = false }: { r: RideIncident; showBike?: boolean }) {
  const parts = r.affected.filter((a) => !a.repair).map((a) => a.label)
  return (
    <li className="todo-item">
      <Box />
      <div>
        <div>
          <strong>{r.label}</strong> · {when(r.on)}
          {showBike && r.bike && <span> · {r.bike}</span>}
          {r.ride_label && <span className="muted"> · {r.ride_label}</span>}
        </div>
        {r.text && <div className="todo-why">{r.text}</div>}
        {parts.length > 0 && <div className="todo-why">{tr('Still to fix: {parts}', { parts: parts.join(', ') })}</div>}
      </div>
    </li>
  )
}

function Section({ title, children, count }: { title: string; count: number; children: ReactNode }) {
  if (!count) return null
  return (
    <section className="todo-section">
      <h3>{title}</h3>
      <ul className="todo-list">{children}</ul>
    </section>
  )
}

export default function TodoPrintPage() {
  useCrumb('/todo', tr('Print to-do list'))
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

  const groups = bikes.map((b) => {
    const tasks = data.queue.filter((t) => t.bike_id === b.id)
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
  const own = withShopping ? (data.shopping_items ?? []) : []
  const filled = groups.filter((g) => g.now.length + g.soon.length + g.incidents.length > 0)
  const total = filled.reduce((n, g) => n + g.now.length + g.soon.length + g.incidents.length, 0) + otherIncidents.length + shopping.length + own.length
  const scope = bikeId === null ? tr('All bikes') : (bikes[0]?.name ?? '')

  return (
    <div className="todo-page">
      <div className="todo-controls no-print">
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
        <p className="small muted">{tr('Print opens your browser\'s print window; choose "Save as PDF" there for a file.')}</p>
      </div>

      <article className="todo-sheet">
        <header className="todo-head">
          <h1>{tr('To-do list')}</h1>
          <div className="muted">
            {tr('Bike Log')} · {when(today())} · {scope} · {trn('{n} open item', '{n} open items', total)}
          </div>
        </header>
        {total === 0 && <p>{tr('Nothing open right now.')}</p>}
        {filled.map((g) => (
          <section key={g.bike.id} className="todo-bike">
            <h2>{g.bike.name}</h2>
            <Section title={tr('Due now')} count={g.now.length}>
              {g.now.map((t) => (
                <TaskRow key={`${t.component_id ?? 'bike'}-${t.rule_code}`} t={t} />
              ))}
            </Section>
            <Section title={tr('Coming up soon')} count={g.soon.length}>
              {g.soon.map((t) => (
                <TaskRow key={`${t.component_id ?? 'bike'}-${t.rule_code}`} t={t} />
              ))}
            </Section>
            <Section title={tr('Open incidents')} count={g.incidents.length}>
              {g.incidents.map((r) => (
                <IncidentRow key={r.group} r={r} />
              ))}
            </Section>
          </section>
        ))}
        {otherIncidents.length > 0 && (
          <section className="todo-bike">
            <h2>{tr('Other')}</h2>
            <Section title={tr('Open incidents')} count={otherIncidents.length}>
              {otherIncidents.map((r) => (
                <IncidentRow key={r.group} r={r} showBike />
              ))}
            </Section>
          </section>
        )}
        {shopping.length + own.length > 0 && (
          <section className="todo-bike">
            <h2>{tr('Shopping list')}</h2>
            <ul className="todo-list">
              {own.map((i) => (
                <li key={`i${i.id}`} className="todo-item">
                  <Box />
                  <div>
                    <strong>
                      {i.description} · {i.qty.toLocaleString(locale)}×
                    </strong>
                    <div className="todo-why">
                      {i.status === 'ORDERED' ? tr('ordered') : tr('your list')}
                      {i.notes ? ` · ${i.notes}` : ''}
                    </div>
                  </div>
                </li>
              ))}
              {shopping.map((s) => (
                <li key={`${s.source ?? ''}${s.consumable_id ?? s.product_id ?? s.component_type}`} className="todo-item">
                  <Box />
                  <div>
                    <strong>{s.name}</strong>
                    <div className="todo-why">{tr('buy {qty} · {available} at home, keep {min}', { qty: s.suggested_qty, available: s.available, min: s.min_stock })}</div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="todo-notes">
          <h3>{tr('Notes')}</h3>
          <div className="todo-lines" />
        </section>
        <p className="footnote">{data.safety_note}</p>
      </article>
    </div>
  )
}
