import { km } from '../format'
import { tr, trn } from '../i18n'
import type { Task } from '../types'

/** Short urgency line from the backend's own numbers ("197 km overdue", "in 64 km · in 12 days"). */
export function urgency(t: Task): { text: string; tone: 'bad' | 'warn' } | null {
  const r = t.remaining_km
  const d = t.days_left
  const whole = (v: number) => km(Math.abs(v), 0)
  if (!['OVERDUE', 'DUE', 'DUE_SOON', 'ATTENTION'].includes(t.status)) return null
  if (r !== null && r !== undefined && r < 0) return { text: tr('{km} overdue', { km: (t.km_at_least ? '≥ ' : '') + whole(r) }), tone: 'bad' }
  if (d !== null && d !== undefined && d < 0) return { text: trn('{n} day overdue', '{n} days overdue', -d), tone: 'bad' }
  if (t.status === 'OVERDUE' || t.status === 'DUE') return { text: tr('due now'), tone: t.status === 'OVERDUE' ? 'bad' : 'warn' }
  if (t.status !== 'DUE_SOON') return null
  const parts: string[] = []
  if (r !== null && r !== undefined) parts.push(tr('in {km}', { km: whole(r) }))
  if (d !== null && d !== undefined && d <= 60) parts.push(trn('in {n} day', 'in {n} days', d))
  return parts.length ? { text: parts.join(' · '), tone: 'warn' } : null
}

