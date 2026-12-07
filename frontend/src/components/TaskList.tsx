import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api, newOpId } from '../api'
import { useApp } from '../context'
import { today, datesIn } from '../format'
import { isSafety, measurement, prioritise, urgency } from './taskText'
import { Icon } from './ui/Icon'
import type { Task } from '../types'
import LogMaintenance from './LogMaintenance'
import { Empty, Sheet, StatusBadge } from './ui'
import { MoreMenu } from './ui/MoreMenu'
import { tr, trn } from '../i18n'

// How the reminder was worked out (the backend's own explanation). Folded by default: the row already says
// what, where and how urgent; "How it's worked out" opens the full calculation.
function Why({ text }: { text: string }) {
  return (
    <details className="task-details">
      <summary>{tr('How it’s worked out')}</summary>
      <div className="task-why">{text}</div>
    </details>
  )
}

const NOW = ['OVERDUE', 'DUE', 'ATTENTION']

/** "GP5000 front (Aurora SL)" on Aurora SL → "GP5000 front": the bike is named next to it anyway. */
function partName(t: Task): string {
  const c = t.component ?? ''
  return t.bike && c.endsWith(` (${t.bike})`) ? c.slice(0, -(t.bike.length + 3)) : c
}

/**
 * Reminders in the same order on every screen: what is due now stays open, then coming up soon,
 * and the rest folds away (snoozed, "need a first entry", up to date).
 */
export function GroupedTasks({ tasks, onChange, foldSoon = false, before, nothingDue = tr('Nothing due right now.'), groupByBike = false, oneBike = false }: { tasks: Task[]; onChange: () => void; foldSoon?: boolean; before?: ReactNode; nothingDue?: string | null; groupByBike?: boolean; /** all tasks are of one bike (the bike page): no bike name on each row */ oneBike?: boolean }) {
  const now = prioritise(tasks.filter((t) => NOW.includes(t.status)))
  const soon = tasks.filter((t) => t.status === 'DUE_SOON')
  const snoozed = tasks.filter((t) => t.status === 'SNOOZED')
  const first = tasks.filter((t) => t.status === 'INSUFFICIENT_INFO')
  const fine = tasks.filter((t) => !NOW.includes(t.status) && !['DUE_SOON', 'SNOOZED', 'INSUFFICIENT_INFO'].includes(t.status))
  const plural = (n: number) => trn('{n} reminder', '{n} reminders', n)
  const fold = (key: string, title: string, hint: string, rows: Task[]) =>
    rows.length > 0 && (
      <details className="task-group" data-group={key}>
        <summary>
          <strong>{title}</strong> <span className="muted small">{hint}</span>
        </summary>
        <TaskList tasks={rows} onChange={onChange} oneBike={oneBike} />
      </details>
    )
  const openNow = foldSoon ? now : [...now, ...soon]
  return (
    <>
      {openNow.length ? <TaskList tasks={openNow} onChange={onChange} oneBike={oneBike} groupByBike={groupByBike} /> : nothingDue && <p className="small muted">{nothingDue}</p>}
      {before}
      {foldSoon && fold('soon', tr('Coming up soon'), plural(soon.length), soon)}
      {fold('snoozed', tr('Snoozed'), plural(snoozed.length), snoozed)}
      {fold('first', tr('Need a first entry'), tr('{plural} start counting once you log the last time it was done', { plural: plural(first.length) }), first)}
      {fold('ok', tr('Up to date'), plural(fine.length), fine)}
    </>
  )
}

/**
 * One row per reminder, built around what to do: the action, the part and bike, how urgent it is and
 * why (two lines, "more" unfolds). One main button (Log, or Swap/Wax/Replace where that is the job);
 * snooze and the rest sit in the ⋯ menu. Snoozing records no maintenance.
 */
export default function TaskList({ tasks, onChange, emptyText = tr('Nothing due by recorded usage.'), groupByBike = false, oneBike = false }: { tasks: Task[]; onChange: () => void; emptyText?: string; groupByBike?: boolean; oneBike?: boolean }) {
  const { toast, meta } = useApp()
  const [logging, setLogging] = useState<Task | null>(null)
  const [error, setError] = useState<string | null>(null)
  if (!tasks.length) return <Empty title={emptyText}>{meta.safety_note}</Empty>

  async function snooze(t: Task, body: { until_date?: string; extra_km?: number }) {
    try {
      const who = t.component_id ? { component_id: t.component_id } : { bike_id: t.bike_id }
      await api.post('/maintenance/snooze', { ...who, rule_code: t.rule_code, ...body })
      toast(tr('Snoozed "{name}" for {x}. No maintenance recorded.', { name: t.name, x: t.component ?? t.bike }))
      onChange()
    } catch (e) {
      setError((e as Error).message)
    }
  }
  async function swap(t: Task) {
    if (!t.rotation?.to) return
    try {
      const r = await api.post<{ result: { text: string } }>(`/bikes/${t.rotation.bike_id}/chains/swap`, { to_component_id: t.rotation.to, at: new Date().toISOString() }, newOpId())
      toast(r.result.text)
      onChange()
    } catch (e) {
      setError((e as Error).message)
    }
  }
  async function unsnooze(t: Task) {
    await api.del(`/maintenance/snooze/${t.snooze_id}`)
    onChange()
  }
  // from the local "today" (the app's timezone), not the UTC date
  const inDays = (n: number) => new Date(Date.parse(`${today()}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10)

  const row = (t: Task) => {
    const urg = urgency(t)
    const meas = measurement(t)
    const safety = isSafety(t)
    const canLog = !t.rotation && t.trigger !== 'LIFETIME' && (t.status !== 'ATTENTION' || !t.component_id) && t.status !== 'NOT_APPLICABLE'
    const canSnooze = ['DUE', 'OVERDUE', 'DUE_SOON'].includes(t.status)
    return (
      <li key={`${t.component_id ?? 'bike' + t.bike_id}-${t.rule_code}`} className={`task task-${t.status.toLowerCase()} ${safety ? 'task-safety' : ''}`}>
        <div className="task-main">
          <StatusBadge status={t.status} />
          <div className="task-body">
            <div className="task-title">{t.name}</div>
            <div className="task-where">
              {t.component_id ? (
                <>
                  <Link to={`/inventory/${t.component_id}`}>{partName(t)}</Link>
                  {t.bike && !groupByBike && !oneBike && <span className="muted"> · {t.bike}</span>}
                </>
              ) : (
                <>
                  <Link to={`/bikes/${t.bike_id}`}>{t.bike}</Link> <span className="muted">{tr('(whole bike)')}</span>
                </>
              )}
            </div>
            {(urg || meas) && (
              <div className="task-urgency-line">
                {urg && (
                  <span className={`task-urgency task-urgency-${urg.tone}`}>
                    {safety && <Icon name="warning" size={16} />} {urg.text}
                  </span>
                )}
                {urg && meas && <span className="muted"> · </span>}
                {meas && <span className="task-measure">{meas}</span>}
              </div>
            )}
            <Why text={datesIn(t.explanation)} />
            {t.forecast && !['DUE', 'OVERDUE'].includes(t.status) && <div className="task-forecast small muted">{datesIn(t.forecast.text)}</div>}
          </div>
        </div>
        <div className="task-actions">
          {t.rotation?.to && (
            <button className="btn btn-small btn-log" onClick={() => swap(t)}>
              {tr('Swap to')} {t.rotation.to_label}
            </button>
          )}
          {t.rotation?.kind === 'WAX' && (
            <Link className="btn btn-small btn-log" to={`/bikes/${t.rotation.bike_id}`}>
              {tr('Wax chains')}
            </Link>
          )}
          {t.trigger === 'LIFETIME' && t.component_id && (
            <Link className="btn btn-small btn-log" to={`/inventory/${t.component_id}?do=replace`}>
              {tr('Replace…')}
            </Link>
          )}
          {canLog && (
            <button className="btn btn-small btn-log" onClick={() => setLogging(t)} title={tr('Log done')}>
              {tr('Log')}
            </button>
          )}
          <MoreMenu label={tr('More for {name}', { name: t.name })}>
            {t.trigger === 'LIFETIME' && t.component_id && (
              <button type="button" role="menuitem" onClick={() => setLogging(t)}>
                {tr('Log inspection')}
              </button>
            )}
            {t.status === 'SNOOZED' && (
              <button type="button" role="menuitem" onClick={() => unsnooze(t)}>
                {tr('Unsnooze')}
              </button>
            )}
            {canSnooze && (
              <button type="button" role="menuitem" onClick={() => snooze(t, { until_date: inDays(7) })}>
                {tr('Snooze 7 days')}
              </button>
            )}
            {canSnooze && t.used_km !== undefined && t.used_km !== null && (
              <button type="button" role="menuitem" onClick={() => snooze(t, { extra_km: 100 })}>
                {tr('+100 km')}
              </button>
            )}
            {t.component_id ? (
              <Link role="menuitem" to={`/inventory/${t.component_id}`}>
                {tr('Open part')}
              </Link>
            ) : (
              t.bike_id && (
                <Link role="menuitem" to={`/bikes/${t.bike_id}`}>
                  {tr('Open bike')}
                </Link>
              )
            )}
          </MoreMenu>
        </div>
      </li>
    )
  }

  const ordered = prioritise(tasks)
  const groups: [string, Task[]][] = []
  if (groupByBike) {
    for (const t of ordered) {
      const k = t.bike ?? tr('No bike')
      const g = groups.find((x) => x[0] === k)
      if (g) g[1].push(t)
      else groups.push([k, [t]])
    }
  }
  return (
    <>
      {error && <div className="form-error">{error}</div>}
      {groupByBike ? (
        groups.map(([name, rows]) => (
          <div key={name} className="task-bike-group">
            <h3 className="task-bike-head">
              {name} <span className="muted">· {rows.length}</span>
            </h3>
            <ul className="tasks">{rows.map(row)}</ul>
          </div>
        ))
      ) : (
        <ul className="tasks">{ordered.map(row)}</ul>
      )}
      {logging && (
        <Sheet title={tr('Log: {name}', { name: logging.name })} onClose={() => setLogging(null)}>
          <LogMaintenance
            componentId={logging.component_id}
            bikeId={logging.component_id ? null : logging.bike_id}
            actionCode={logging.action_code}
            onDone={(msg) => {
              setLogging(null)
              toast(msg)
              onChange()
            }}
          />
        </Sheet>
      )}
    </>
  )
}
