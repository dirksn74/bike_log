import { km } from '../format'
import { locale, tr, trn } from '../i18n'
import type { Task } from '../types'

/** Short urgency line from the backend's own numbers ("197 km overdue", "in 64 km · in 12 days"). */
export function urgency(t: Task): { text: string; tone: 'bad' | 'warn' } | null {
  const r = t.remaining_km
  const d = t.days_left
  const whole = (v: number) => km(Math.abs(v), 0)
  if (!['OVERDUE', 'DUE', 'DUE_SOON', 'ATTENTION'].includes(t.status)) return null
  if (r !== null && r !== undefined && r < 0) return { text: tr('{km} overdue', { km: (t.km_at_least ? '≥ ' : '') + whole(r) }), tone: 'bad' }
  if (d !== null && d !== undefined && d < 0) return { text: trn('{n} day overdue', '{n} days overdue', -d), tone: 'bad' }
  // a window rule (top-up 250–300 km after hot wax) past its window: say by how much, like the other rules
  const w = t.window_max_km, u = t.used_km
  if (t.status === 'OVERDUE' && w != null && u != null && u > w) return { text: tr('{km} overdue', { km: whole(u - w) }), tone: 'bad' }
  // "Overdue" badge and "due now" in one row read as two answers (Dirk 2026-12-07): the line follows the status
  if (t.status === 'OVERDUE') return { text: tr('overdue'), tone: 'bad' }
  if (t.status === 'DUE') return { text: tr('due now'), tone: 'warn' }
  if (t.status === 'ATTENTION' || isSafety(t)) return { text: safetyText(t), tone: 'bad' }
  if (t.status !== 'DUE_SOON') return null
  const parts: string[] = []
  if (r !== null && r !== undefined) parts.push(tr('in {km}', { km: whole(r) }))
  if (d !== null && d !== undefined && d <= 60) parts.push(trn('in {n} day', 'in {n} days', d))
  return parts.length ? { text: parts.join(' · '), tone: 'warn' } : null
}


/**
 * Safety first (Dirk 2026-12-06): a frame and fork inspection after a crash, a check after an incident and
 * a check whose last result needs action are about whether the bike is safe to ride. They are listed before
 * routine km/time maintenance, whatever their status order; nothing in the calculation changes.
 */
export function isSafety(t: Task): boolean {
  return t.status === 'ATTENTION' || t.rule_code.startsWith('ATTENTION_')
}

/** Safety items first, then the backend's own order (overdue, due, due soon …), stable. */
export function prioritise(tasks: Task[]): Task[] {
  return [...tasks.filter(isSafety), ...tasks.filter((t) => !isSafety(t))]
}

/** The short line for a safety item ("Inspect before the next ride"). */
export function safetyText(t: Task): string {
  if (t.rule_code === 'ATTENTION_CRASH') return tr('Inspect before the next ride')
  if (t.rule_code.startsWith('ATTENTION_AFTER_')) return tr('Check after the incident')
  return tr('Last check found a problem')
}

/** The measurement behind the urgency, e.g. "1,197 of 1,000 km"; empty when the rule has no km interval. */
export function measurement(t: Task): string {
  if (t.used_km != null && t.window_max_km != null && !t.interval_km) {
    const lo = t.window_min_km != null ? `${Math.round(t.window_min_km).toLocaleString(locale)}–` : ''
    return tr('{used} of {interval}', { used: Math.round(t.used_km).toLocaleString(locale), interval: lo + km(t.window_max_km, 0) })
  }
  if (t.used_km === null || t.used_km === undefined || !t.interval_km) return ''
  const used = Math.round(t.used_km).toLocaleString(locale)
  return tr('{used} of {interval}', { used: (t.km_at_least ? '≥ ' : '') + used, interval: km(t.interval_km, 0) })
}
