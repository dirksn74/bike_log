import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, newOpId } from '../api'
import { today, when } from '../format'
import { useApi } from '../hooks'
import type { JournalRow } from '../types'
import { Card, Empty, ErrorBox, FormError, Loading, Tag } from './ui'
import { confirmAction } from './ui/confirm'
import { tr, lc } from '../i18n'

// Dated notes on a bike or a part. Notes written on maintenance entries show up here too (read-only),
// and on a bike also the part changes (put on, off, replaced, moved, also tires on its wheels), so there is
// one place to read what happened.
export default function Journal({ bikeId, componentId, className = '' }: { bikeId?: number; componentId?: number; className?: string }) {
  const query = bikeId ? `bike_id=${bikeId}` : `component_id=${componentId}`
  const { data, error, loading, reload } = useApi<JournalRow[]>(`/journal?${query}`)
  const [f, setF] = useState({ on: today(), kind: 'NOTE', text: '' })
  const [opId, setOpId] = useState(newOpId)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ id: number; text: string; on: string } | null>(null)

  async function add() {
    setBusy(true)
    setErr(null)
    try {
      await api.post('/journal', { ...f, bike_id: bikeId ?? null, component_id: componentId ?? null }, opId)
      setF({ on: today(), kind: 'NOTE', text: '' })
      setOpId(newOpId())
      reload()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  async function act(fn: () => Promise<unknown>) {
    setErr(null)
    try {
      await fn()
      setEditing(null)
      reload()
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  return (
    <Card title={tr('Journal')} className={className}>
      <div className="journal-add">
        <input type="date" aria-label={tr('Journal date')} value={f.on} onChange={(e) => setF({ ...f, on: e.target.value })} />
        <select aria-label={tr('Journal kind')} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
          <option value="NOTE">{tr('Note')}</option>
          <option value="ISSUE">{tr('Issue')}</option>
        </select>
        <textarea aria-label={tr('Journal note')} rows={2} value={f.text} placeholder={tr('What happened? e.g. creak when climbing out of the saddle')} onChange={(e) => setF({ ...f, text: e.target.value })} />
        <button className="btn btn-primary" disabled={busy || !f.text.trim()} onClick={add}>
          {busy ? tr('Saving…') : tr('Add note')}
        </button>
      </div>
      <FormError error={err} />
      {loading && !data && <Loading />}
      {error && <ErrorBox error={error} onRetry={reload} />}
      {data && data.length === 0 && <Empty title={tr('No notes yet')}>{tr('Notes and issues you add here are kept with their date.')}</Empty>}
      {data && data.length > 0 && (
        <ul className="list journal">
          {data.map((r) => (
            <li key={`${r.source}${r.id}${r.ref ?? ''}`}>
              <span className="muted small journal-date">{when(r.on)}</span>
              <span className="journal-text">
                {r.kind === 'ISSUE' && <Tag tone={r.open_issue ? 'warn' : 'good'}>{r.open_issue ? tr('open issue') : `resolved ${when(r.resolved_on)}`}</Tag>}
                {r.kind === 'MAINTENANCE' && <Tag tone="info">{tr('maintenance')}</Tag>}
                {r.kind === 'PART_CHANGE' && <Tag tone="neutral">{tr('part change')}</Tag>}
                {r.incident_label && <Tag tone="bad">{lc(r.incident_label)}</Tag>}{' '}
                {r.ride_id && (
                  <>
                    <Link to={`/rides?open=${r.ride_id}`}>{r.ride_label}</Link>
                    {r.ride_conditions === 'WET' ? tr(' (wet)') : ''}:{' '}
                  </>
                )}
                {(bikeId || r.via_child) && r.component_label && r.component_id && (
                  <>
                    <Link to={`/inventory/${r.component_id}`}>{r.component_label}</Link>:{' '}
                  </>
                )}
                {editing?.id === r.id && r.source === 'JOURNAL' ? (
                  <span className="journal-edit">
                    <input type="date" aria-label={tr('Edit date')} value={editing.on} onChange={(e) => setEditing({ ...editing, on: e.target.value })} />
                    <textarea aria-label={tr('Edit note')} rows={2} value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} />
                    <button className="btn btn-small btn-primary" onClick={() => act(() => api.patch(`/journal/${r.id}`, { text: editing.text, on: editing.on }))}>
                      {tr('Save')}
                    </button>
                    <button className="btn btn-small" onClick={() => setEditing(null)}>
                      {tr('Cancel')}
                    </button>
                  </span>
                ) : (
                  <span className="pre">{r.text}</span>
                )}
                {r.edited && <span className="muted small"> {tr('(edited)')}</span>}
              </span>
              {r.source === 'JOURNAL' && editing?.id !== r.id && (
                <span className="row-actions">
                  {r.open_issue && (
                    <button className="btn btn-small" onClick={() => act(() => api.patch(`/journal/${r.id}`, { resolved_on: today() }))}>
                      {tr('Resolved')}
                    </button>
                  )}
                  <button className="btn btn-small" onClick={() => setEditing({ id: r.id, text: r.text, on: r.on })}>
                    {tr('Edit')}
                  </button>
                  <button
                    className="btn btn-small"
                    onClick={async () => {
                      if (await confirmAction({ title: tr('Remove this note?'), message: tr('It stays in the history as removed.'), confirmLabel: tr('Remove note'), danger: true })) act(() => api.post(`/journal/${r.id}/void`, { reason: tr('removed by user') }))
                    }}
                  >
                    {tr('Remove')}
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
