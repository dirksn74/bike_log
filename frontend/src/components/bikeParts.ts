// Phase 3 (bike page as a component workspace): the installed parts of a bike in the groups a rider thinks in
// (Drivetrain, Wheels and tires, Brakes …) and the service state of each part and group. Everything here is
// derived from what the backend already sends: the setup tree (/bikes/{id}.setup) and the bike's reminder
// queue with OK rows (/bikes/{id}.queue). No new rules, no health scores.
import type { ComponentType, SetupRow, Status, Task } from '../types'
import { tr } from '../i18n'

export type PartGroup = 'DRIVETRAIN' | 'WHEELS' | 'BRAKES' | 'SHIFTING' | 'FRAME' | 'OTHER'

export const PART_GROUPS: [PartGroup, string][] = [
  ['DRIVETRAIN', tr('Drivetrain')],
  ['WHEELS', tr('Wheels and tires')],
  ['BRAKES', tr('Brakes')],
  ['SHIFTING', tr('Shifting and electronics')],
  ['FRAME', tr('Frame and cockpit')],
  ['OTHER', tr('Other')],
]

// catalog category → group; the Di2 / AXS battery goes with the shifting
const CATEGORY: Record<string, PartGroup> = {
  Drivetrain: 'DRIVETRAIN',
  Wheels: 'WHEELS',
  Brakes: 'BRAKES',
  Controls: 'SHIFTING',
  Electronics: 'SHIFTING',
  Frame: 'FRAME',
  Cockpit: 'FRAME',
  'Contact points': 'FRAME',
}

export function groupOfType(type: string, types: ComponentType[]): PartGroup {
  if (type === 'BATTERY') return 'SHIFTING'
  return CATEGORY[types.find((t) => t.code === type)?.category ?? ''] ?? 'OTHER'
}

/** A setup row placed in its group: depth counts only parents in the same group; a part whose parent is in
 *  another group (cassette on the rear wheel, rotor on the front wheel) starts at depth 0 and says where it sits. */
export interface PlacedRow {
  row: SetupRow
  depth: number
  on: SetupRow | null
}

export function placeRows(setup: SetupRow[], types: ComponentType[]): Record<PartGroup, PlacedRow[]> {
  const byId = new Map(setup.map((r) => [r.component_id, r]))
  const groupOf = new Map(setup.map((r) => [r.component_id, groupOfType(r.component_type, types)]))
  const out = Object.fromEntries(PART_GROUPS.map(([g]) => [g, [] as PlacedRow[]])) as Record<PartGroup, PlacedRow[]>
  for (const r of setup) {
    const g = groupOf.get(r.component_id)!
    let depth = 0
    let p = r.parent_component_id !== null ? byId.get(r.parent_component_id) : undefined
    const parent = p ?? null
    while (p && groupOf.get(p.component_id) === g) {
      depth++
      p = p.parent_component_id !== null ? byId.get(p.parent_component_id) : undefined
    }
    out[g].push({ row: r, depth, on: parent && groupOf.get(parent.component_id) !== g ? parent : null })
  }
  return out
}

// statuses that say something about a part; OK, done-this-cycle, off and not-for-this-setup do not
const RANK: Partial<Record<Status, number>> = { OVERDUE: 0, ATTENTION: 1, DUE: 1, DUE_SOON: 2, INSUFFICIENT_INFO: 3, SNOOZED: 4, OK: 5 }
export const NEEDS_WORK: Status[] = ['OVERDUE', 'ATTENTION', 'DUE', 'DUE_SOON']

/** The most urgent reminder state of each part (worst first), from the bike's queue. Parts without any
 *  reminder are not in the map. */
export function partStatus(queue: Task[]): Map<number, Status> {
  const out = new Map<number, Status>()
  for (const t of queue) {
    if (t.component_id === null || RANK[t.status] === undefined) continue
    const cur = out.get(t.component_id)
    if (cur === undefined || RANK[t.status]! < RANK[cur]!) out.set(t.component_id, t.status)
  }
  return out
}

export interface GroupCounts {
  overdue: number
  due: number
  soon: number
  unknown: number
  snoozed: number
  ok: number
  parts: number
}

/** How many parts of a group are in each state (each part counted once, by its most urgent reminder). */
export function groupCounts(rows: PlacedRow[], status: Map<number, Status>): GroupCounts {
  const c: GroupCounts = { overdue: 0, due: 0, soon: 0, unknown: 0, snoozed: 0, ok: 0, parts: rows.length }
  for (const { row } of rows) {
    const s = status.get(row.component_id)
    if (s === 'OVERDUE') c.overdue++
    else if (s === 'DUE' || s === 'ATTENTION') c.due++
    else if (s === 'DUE_SOON') c.soon++
    else if (s === 'INSUFFICIENT_INFO') c.unknown++
    else if (s === 'SNOOZED') c.snoozed++
    else if (s === 'OK') c.ok++
  }
  return c
}

/** The pills for a group: one per state that occurs, worst first; "OK" only when every part with a reminder is OK. */
export function groupPills(c: GroupCounts): { text: string; tone: 'bad' | 'warn' | 'ok' | 'neutral' }[] {
  const out: { text: string; tone: 'bad' | 'warn' | 'ok' | 'neutral' }[] = []
  if (c.overdue) out.push({ text: tr('{n} overdue', { n: c.overdue }), tone: 'bad' })
  if (c.due) out.push({ text: tr('{n} due', { n: c.due }), tone: 'bad' })
  if (c.soon) out.push({ text: tr('{n} soon', { n: c.soon }), tone: 'warn' })
  if (c.unknown) out.push({ text: tr('{n} without a first entry', { n: c.unknown }), tone: 'neutral' })
  if (c.snoozed) out.push({ text: tr('{n} snoozed', { n: c.snoozed }), tone: 'neutral' })
  if (!out.length && c.ok) out.push({ text: 'OK', tone: 'ok' })
  return out
}

export const STATUS_PILL: Partial<Record<Status, ['bad' | 'warn' | 'ok' | 'neutral', string]>> = {
  OVERDUE: ['bad', tr('Overdue')],
  DUE: ['bad', tr('Due')],
  ATTENTION: ['bad', tr('Check')],
  DUE_SOON: ['warn', tr('Soon')],
  INSUFFICIENT_INFO: ['neutral', tr('No first entry')],
  SNOOZED: ['neutral', tr('Snoozed')],
}
