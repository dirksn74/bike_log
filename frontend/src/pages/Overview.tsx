import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Empty, ErrorBox, Icon, Loading, Sheet, StatusBadge, Tag } from '../components/ui'
import { BikePhoto } from '../components/BikePhoto'
import { IncidentRows } from '../components/Incidents'
import LogMaintenance from '../components/LogMaintenance'
import TaskList from '../components/TaskList'
import { prioritise, urgency } from '../components/taskText'
import { useApp } from '../context'
import { certaintyLabel, km, usageText, when } from '../format'
import { useApi } from '../hooks'
import type { Bike, BrakeRow, ChainRow, RideIncident, RideRow, ShoppingItem, ShoppingListItem, SpareCheck, Task } from '../types'
import { ChainStateTag } from './Inventory'
import { locale, tr, trn, unitWord } from '../i18n'

interface Overview {
  bikes: Bike[]
  queue: Task[]
  chains: ChainRow[]
  brakes: BrakeRow[]
  recent_rides: RideRow[]
  flagged_rides: RideRow[]
  flagged_count: number
  safety_note: string
  shopping_list: ShoppingItem[]
  shopping_items?: ShoppingListItem[]
  spares: SpareCheck[]
  open_incidents: RideIncident[]
}

const NOW = ['OVERDUE', 'DUE', 'ATTENTION']
const HOME_TASKS = 3

// Needs attention: what is due now, at most five rows, the rest one tap away in Maintenance. Snoozed,
// "need a first entry" and up-to-date reminders live in Maintenance only (Home stays short).
function NeedsAttention({ tasks, reload }: { tasks: Task[]; reload: () => void }) {
  const now = prioritise(tasks.filter((t) => NOW.includes(t.status)))
  return (
    <Card title={<>{tr('Needs attention')} {now.length > 0 && <span className="count count-bad">{now.length}</span>}</>} className="span-2 needs-attention">
      {now.length === 0 ? (
        <p className="all-clear">
          <Icon name="check" /> {tr('Nothing due right now.')}
        </p>
      ) : (
        <TaskList tasks={now.slice(0, HOME_TASKS)} onChange={reload} />
      )}
      {now.length > HOME_TASKS && (
        <Link className="more-link" to="/maintenance">
          {tr('{shown} of {n} · All tasks in Maintenance', { shown: HOME_TASKS, n: now.length })} <Icon name="chevronRight" size={16} />
        </Link>
      )}
    </Card>
  )
}

// Coming up next (by the backend's own order) and how many reminders still need a first entry.
function ComingUp({ tasks }: { tasks: Task[] }) {
  const soon = tasks.filter((t) => t.status === 'DUE_SOON')
  const first = tasks.filter((t) => t.status === 'INSUFFICIENT_INFO').length
  return (
    <Card title={<>{tr('Coming up')} {soon.length > 0 && <span className="count">{soon.length}</span>}</>}>
      {soon.length === 0 ? (
        <p className="small muted">{tr('Nothing coming up soon.')}</p>
      ) : (
        <ul className="list coming-up">
          {soon.slice(0, 6).map((t) => {
            const u = urgency(t)
            return (
              <li key={`${t.component_id ?? 'b' + t.bike_id}-${t.rule_code}`}>
                <strong>{t.name}</strong>
                <span className="small muted">
                  {t.component ?? t.bike}
                  {u && ` · ${u.text}`}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {first > 0 && (
        <Link className="more-link" to="/maintenance?show=first">
          <Icon name="clock" size={16} /> {trn('{n} reminder needs a first entry', '{n} reminders need a first entry', first)} <Icon name="chevronRight" size={16} />
        </Link>
      )}
    </Card>
  )
}

// Garage-wide counts first: how much is overdue, due, open and coming up, each one tap from its list.
function Summary({ tasks, incidents }: { tasks: Task[]; incidents: number }) {
  const overdue = tasks.filter((t) => t.status === 'OVERDUE').length
  const due = tasks.filter((t) => t.status === 'DUE' || t.status === 'ATTENTION').length
  const soon = tasks.filter((t) => t.status === 'DUE_SOON').length
  const tile = (n: number, label: string, to: string, tone: string) => (
    <Link to={to} className={`sum-tile ${n ? `sum-${tone}` : 'sum-zero'}`}>
      <span className="sum-n">{n}</span>
      <span className="sum-label">{label}</span>
    </Link>
  )
  return (
    <nav className="summary span-2" aria-label={tr('Garage summary')}>
      {tile(overdue, tr('overdue'), '/maintenance?show=now', 'bad')}
      {tile(due, tr('due now'), '/maintenance?show=now', 'warn')}
      {tile(incidents, trn('open incident', 'open incidents', incidents), '/rides?tab=incidents', 'bad')}
      {tile(soon, tr('coming up'), '/maintenance?show=soon', 'neutral')}
    </nav>
  )
}

// The garage: one card per bike with its photo, what is overdue or due, open incidents, then the km.
function Garage({ bikes, tasks, incidents }: { bikes: Bike[]; tasks: Task[]; incidents: RideIncident[] }) {
  return (
    <div className="garage span-2" aria-label={tr('Bikes')}>
      {bikes.map((b) => {
        const mine = tasks.filter((t) => t.bike_id === b.id)
        const overdue = mine.filter((t) => t.status === 'OVERDUE').length
        const due = mine.filter((t) => t.status === 'DUE' || t.status === 'ATTENTION').length
        const inc = incidents.filter((i) => i.bike_id === b.id).length
        return (
          <Link key={b.id} to={`/bikes/${b.id}`} className="garage-card">
            <BikePhoto bike={b} />
            <span className="garage-info">
              <strong className="garage-name">{b.name}</strong>
              <span className="garage-status">
                {overdue > 0 && <span className="pill pill-bad">{trn('{n} overdue', '{n} overdue', overdue)}</span>}
                {due > 0 && <span className="pill pill-warn">{trn('{n} due', '{n} due', due)}</span>}
                {inc > 0 && (
                  <span className="pill pill-bad">
                    <Icon name="alert" size={14} /> {trn('{n} open incident', '{n} open incidents', inc)}
                  </span>
                )}
                {overdue + due + inc === 0 && (
                  <span className="pill pill-ok">
                    <Icon name="check" size={14} /> {tr('Nothing due')}
                  </span>
                )}
                {b.status === 'RETIRED' && <Tag>{tr('retired')}</Tag>}
              </span>
              <span className="garage-km" title={certaintyLabel(b.usage)}>
                {usageText(b.usage)} · {trn('{n} ride', '{n} rides', b.usage.ride_count ?? 0)}
              </span>
            </span>
          </Link>
        )
      })}
    </div>
  )
}

function ShoppingCard({ items, own, spares }: { items: ShoppingItem[]; own: ShoppingListItem[]; spares: SpareCheck[] }) {
  return (
    <Card title={tr('Shopping list')} actions={<Link to="/inventory?tab=shopping">{tr('Inventory')}</Link>}>
      {items.length + own.length === 0 ? (
        <p className="small muted">{tr('Nothing to buy: stock and spares are above their minimum.')}</p>
      ) : (
        <ul className="list">
          {own.map((i) => (
            <li key={`i${i.id}`}>
              <strong>{i.description}</strong>
              <span className="small">
                {i.qty.toLocaleString(locale)}× · {i.status === 'ORDERED' ? tr('ordered') : tr('your list')}
              </span>
            </li>
          ))}
          {items.map((s) => (
            <li key={`${s.source ?? ''}${s.consumable_id ?? s.product_id ?? s.component_type}`}>
              <strong>{s.name}</strong>
              <span className="small">
                {tr('buy {qty} · {available} at home, keep {min}', { qty: s.suggested_qty, available: s.available, min: s.min_stock })}
              </span>
            </li>
          ))}
        </ul>
      )}
      {spares.length > 0 && (
        <details className="task-group" data-group="spares">
          <summary>
            <strong>{tr('Spares at home')}</strong> <span className="muted small">{spares.map((r) => `${r.have} ${unitWord(r.unit, r.have)}`).join(' · ')}</span>
          </summary>
          <ul className="list">
            {spares.map((r) => (
              <li key={r.component_type}>
                <span>{r.type_name}</span>
                <span className="small">{r.text}</span>
                {r.low && <Tag tone="warn">{tr('low')}</Tag>}
              </li>
            ))}
          </ul>
          <p className="small muted">{tr('Change how many to keep under Settings → Workshop and inventory.')}</p>
        </details>
      )}
    </Card>
  )
}

export default function OverviewPage() {
  const { data, error, loading, reload } = useApi<Overview>('/overview')
  const { toast } = useApp()
  const [logging, setLogging] = useState(false)
  if (loading && !data) return <Loading what={tr('Loading overview')} />
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />
  if (!data) return null
  if (!data.bikes.length)
    return (
      <Empty title={tr('Welcome to Bike Log')}>
        {tr('Start with a bike:')} <Link to="/bikes">{tr('add your first bike')}</Link>{tr(', then add components with just a type and a name. Details can come later.')}
      </Empty>
    )
  const spare = data.chains.filter((c) => c.location.state !== 'INSTALLED' && c.state !== 'RETIRED')
  return (
    <div className="home">
      <div className="page-head">
        <h1 className="page-title">{tr('Home')}</h1>
        <div className="page-actions">
          <Link className="btn btn-ghost" to="/todo" aria-label={tr('Print to-do list')} title={tr('Print to-do list')}>
            <Icon name="print" /> <span className="hide-phone">{tr('Print to-do list')}</span>
          </Link>
          <button className="btn btn-primary" onClick={() => setLogging(true)} title={tr('Cleaning, lubing, waxing, charging, checks, bleeds, repairs: anything you did to the bike or a part')}>
            <Icon name="plus" /> {tr('Record maintenance')}
          </button>
        </div>
      </div>
    <div className="grid">
      <Summary tasks={data.queue} incidents={data.open_incidents.length} />
      <Garage bikes={data.bikes} tasks={data.queue} incidents={data.open_incidents} />
      <NeedsAttention tasks={data.queue} reload={reload} />
      {data.open_incidents.length > 0 && (
        <Card title={<>{tr('Open incidents')} <span className="count count-bad">{data.open_incidents.length}</span></>} className="span-2 open-incidents">
          <IncidentRows incidents={data.open_incidents} bikeName={null} showRide showBike onChanged={reload} compact />
        </Card>
      )}
      <ComingUp tasks={data.queue} />
      {data.flagged_count > 0 && (
        <Card title={tr('Rides to review ({flagged_count})', { flagged_count: data.flagged_count })}>
          <ul className="list">
            {data.flagged_rides.slice(0, 6).map((r) => (
              <li key={r.id}>
                <Link to={`/rides?open=${r.id}`}>{r.name || when(r.ride_date)}</Link>
                <span className="muted small">{r.flags[0].detail}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card title={tr('Recent rides')} actions={<Link to="/rides">{tr('All rides')}</Link>}>
        {data.recent_rides.length === 0 ? (
          <Empty title={tr('No rides yet')}>{tr('Add a ride (bike, date and distance are enough) or import a CSV in Settings.')}</Empty>
        ) : (
          <details className="task-group" data-group="rides">
          <summary>
            <strong>{data.recent_rides[0].name || tr('Ride')}</strong>{' '}
            <span className="muted small">
              {when(data.recent_rides[0].start_time_utc ?? data.recent_rides[0].ride_date)} · {km(data.recent_rides[0].distance_km)} · {trn('{n} recent ride', '{n} recent rides', data.recent_rides.length)}
            </span>
          </summary>
          <ul className="list">
            {data.recent_rides.map((r) => (
              <li key={r.id} className={r.inclusion === 'EXCLUDED' ? 'excluded' : ''}>
                <span>{when(r.start_time_utc ?? r.ride_date)}</span>
                <Link to={`/rides?open=${r.id}`}>{r.name || tr('Ride')}</Link>
                <span>{km(r.distance_km)}</span>
                {r.flags.length > 0 && <Tag tone="warn">{trn('{n} flag', '{n} flags', r.flags.length)}</Tag>}
              </li>
            ))}
          </ul>
          </details>
        )}
      </Card>
      <ShoppingCard items={data.shopping_list} own={data.shopping_items ?? []} spares={data.spares} />
      <Card title={tr('Chains')} actions={<Link to="/inventory?show=all&type=CHAIN">{tr('All chains')}</Link>}>
        {data.chains.length === 0 ? (
          <Empty title={tr('No chains yet')} />
        ) : (
          <details className="task-group" data-group="chains">
          <summary>
            <strong>{trn('{n} chain', '{n} chains', data.chains.length)}</strong>{' '}
            <span className="muted small">{spare.filter((c) => c.state === 'READY_TO_INSTALL').length} {tr('ready to install')}</span>
          </summary>
          <ul className="list">
            {data.chains.map((c) => (
              <li key={c.component_id}>
                <Link to={`/inventory/${c.component_id}`}>{c.label}</Link>
                <ChainStateTag state={c.state} />
                <span className="muted small">{c.text}</span>
              </li>
            ))}
          </ul>
          </details>
        )}
        {spare.some((c) => c.state === 'READY_TO_INSTALL') && <p className="small">{tr('Ready to install:')} {spare.filter((c) => c.state === 'READY_TO_INSTALL').map((c) => c.label).join(', ')}</p>}
      </Card>
      <Card title={tr('Brakes')}>
        {data.brakes.length === 0 ? (
          <Empty title={tr('No brake circuits tracked')}>{tr('Add front and rear brake circuits under Inventory to get fluid reminders.')}</Empty>
        ) : (
          <details className="task-group" data-group="brakes">
          <summary>
            <strong>{trn('{n} brake circuit', '{n} brake circuits', data.brakes.length)}</strong>{' '}
            <span className="muted small">{data.brakes.some((b) => b.fluid && ['OVERDUE', 'DUE', 'DUE_SOON'].includes(b.fluid.status)) ? tr('fluid due soon') : tr('fluid OK or not recorded')}</span>
          </summary>
          <ul className="list">
            {data.brakes.map((b) => (
              <li key={b.component_id}>
                <Link to={`/inventory/${b.component_id}`}>{b.label}</Link>
                {b.fluid && <StatusBadge status={b.fluid.status} />}
                <span className="muted small">{b.fluid?.explanation}</span>
              </li>
            ))}
          </ul>
          </details>
        )}
      </Card>
      <p className="footnote span-2">{data.safety_note}</p>
    </div>
      {logging && (
        <Sheet title={tr('Record maintenance')} onClose={() => setLogging(false)}>
          <LogMaintenance
            onDone={(msg) => {
              setLogging(false)
              toast(msg)
              reload()
            }}
          />
        </Sheet>
      )}
    </div>
  )
}
