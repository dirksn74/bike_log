import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import EventLog from '../components/EventLog'
import FilterBar from '../components/FilterBar'
import LogMaintenance from '../components/LogMaintenance'
import TaskList, { GroupedTasks } from '../components/TaskList'
import { Empty, ErrorBox, Icon, Loading, Sheet } from '../components/ui'
import { useApp } from '../context'
import { useApi } from '../hooks'
import type { Bike, EventRow, Task } from '../types'
import { tr } from '../i18n'

const NOW = ['OVERDUE', 'DUE', 'ATTENTION']
type Show = 'all' | 'now' | 'soon' | 'first' | 'snoozed' | 'ok'
const PICK: Record<Exclude<Show, 'all'>, (t: Task) => boolean> = {
  now: (t) => NOW.includes(t.status),
  soon: (t) => t.status === 'DUE_SOON',
  first: (t) => t.status === 'INSUFFICIENT_INFO',
  snoozed: (t) => t.status === 'SNOOZED',
  ok: (t) => !NOW.includes(t.status) && !['DUE_SOON', 'SNOOZED', 'INSUFFICIENT_INFO'].includes(t.status),
}

/**
 * Maintenance: "To do" (every reminder, filtered by bike and by a status chip, grouped by bike) and
 * "Service log" (what was done). One "Record maintenance" button for work that no reminder asked for.
 */
export default function MaintenancePage() {
  const { toast, meta } = useApp()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'log' ? 'log' : 'todo'
  const show = (params.get('show') as Show) || 'all'
  const [bike, setBike] = useState('')
  const set = (next: { tab?: string; show?: string }) => {
    const p: Record<string, string> = {}
    const t = next.tab ?? tab
    const s = next.show ?? show
    if (t !== 'todo') p.tab = t
    if (t === 'todo' && s !== 'all') p.show = s
    setParams(p)
  }
  const bikes = useApi<Bike[]>('/bikes')
  const q = useApi<Task[]>(`/maintenance/queue?include_ok=${show === 'ok'}${bike ? `&bike_id=${bike}` : ''}`)
  const events = useApi<EventRow[]>(tab === 'log' ? `/maintenance/events?limit=50${bike ? `&bike_id=${bike}` : ''}` : null)
  const [logging, setLogging] = useState(false)
  const refresh = () => {
    q.reload()
    events.reload()
  }
  const tasks = q.data ?? []
  const count = (k: Exclude<Show, 'all'>) => tasks.filter(PICK[k]).length
  const multiBike = (bikes.data?.length ?? 0) > 1 && !bike
  return (
    <div className="maintenance">
      <div className="page-head">
        <h1 className="page-title">{tr('Maintenance')}</h1>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setLogging(true)} title={tr('Cleaning, lubing, waxing, charging, checks, bleeds, repairs: anything you did to the bike or a part')}>
            <Icon name="plus" /> {tr('Record maintenance')}
          </button>
        </div>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'todo'} className={`tab ${tab === 'todo' ? 'tab-on' : ''}`} onClick={() => set({ tab: 'todo' })}>
          {tr('To do')}
        </button>
        <button role="tab" aria-selected={tab === 'log'} className={`tab ${tab === 'log' ? 'tab-on' : ''}`} onClick={() => set({ tab: 'log' })}>
          {tr('Service log')}
        </button>
      </div>
      <FilterBar
        groups={[
          { id: 'bike', label: tr('Bike'), select: true, value: bike, onChange: setBike, options: [{ key: '', label: tr('All bikes') }, ...(bikes.data ?? []).map((b) => ({ key: String(b.id), label: b.name }))] },
          ...(tab === 'todo'
            ? [
                {
                  id: 'show',
                  label: tr('Show'),
                  value: show,
                  onChange: (k: string) => set({ show: k }),
                  options: [
                    { key: 'all', label: tr('All') },
                    { key: 'now', label: tr('Needs attention'), count: count('now') },
                    { key: 'soon', label: tr('Coming up'), count: count('soon') },
                    { key: 'first', label: tr('Need a first entry'), count: count('first') },
                    { key: 'snoozed', label: tr('Snoozed'), count: count('snoozed') },
                    { key: 'ok', label: tr('Up to date') },
                  ],
                },
              ]
            : []),
        ]}
      />
      {tab === 'todo' && (
        <section className="card">
          {q.loading && !q.data && <Loading />}
          {q.error && <ErrorBox error={q.error} onRetry={q.reload} />}
          {q.data &&
            (show === 'all' ? (
              q.data.length ? <GroupedTasks tasks={q.data} onChange={refresh} groupByBike={multiBike} /> : <Empty title={tr('Nothing due by recorded usage.')}>{meta.safety_note}</Empty>
            ) : (
              <TaskList tasks={tasks.filter(PICK[show])} onChange={refresh} groupByBike={multiBike} emptyText={tr('No reminders here.')} />
            ))}
          <p className="footnote">
            {meta.safety_note} <Link to="/settings?section=intervals">{tr('Settings → Service intervals')}</Link>
          </p>
        </section>
      )}
      {tab === 'log' && (
        <section className="card">
          {events.loading && !events.data && <Loading />}
          {events.error && <ErrorBox error={events.error} onRetry={events.reload} />}
          {events.data?.length === 0 && <Empty title={tr('Nothing logged yet')}>{tr('Use “Record maintenance”: pick the bike, tap what you did, and the installed parts are preselected.')}</Empty>}
          {events.data && events.data.length > 0 && <EventLog events={events.data} onChanged={refresh} show="both" />}
        </section>
      )}
      {logging && (
        <Sheet title={tr('Record maintenance')} onClose={() => setLogging(false)}>
          <LogMaintenance
            bikeId={bike ? Number(bike) : null}
            onDone={(msg) => {
              setLogging(false)
              toast(msg)
              refresh()
            }}
          />
        </Sheet>
      )}
    </div>
  )
}
