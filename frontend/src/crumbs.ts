// Breadcrumb trail (DECISIONS 104): the way you came to a page below a main menu item, e.g.
// Inventory › Installed › Bottom bracket, or Bikes › TIME NXR › Groupset › Rear derailleur.
// Every page you open from another page is added; going back to a page in the trail (a crumb, the browser's
// back button) cuts the trail there; a main menu item starts a new trail. Opened directly (a bookmark, a
// fresh start), a page gets the trail of where it lives. Pages name themselves with useCrumb().
import { useEffect, useSyncExternalStore } from 'react'
import { tr } from './i18n'

export const MAIN: Record<string, string> = {
  '/': tr('Home'),
  '/bikes': tr('Bikes'),
  '/maintenance': tr('Maintenance'),
  '/rides': tr('Rides'),
  '/inventory': tr('Inventory'),
  '/settings': tr('Settings'),
}

// Inventory's four sections (Phase 5, DECISIONS 162); the nine older tabs (?tab=available, chains …) open the
// section and the filter that hold that content now, so bookmarks keep working
// [key, label, short label for a phone]
export const INVENTORY_TABS: [string, string, string][] = [
  ['parts', tr('Spare parts'), tr('Spares')],
  ['consumables', tr('Consumables'), tr('Materials')],
  ['shopping', tr('Shopping list'), tr('Shopping')],
  ['records', tr('Products and records'), tr('Products')],
]
/** old ?tab= of Inventory → [section, extra parameters] */
export const OLD_INVENTORY_TABS: Record<string, [string, Record<string, string>]> = {
  available: ['parts', {}],
  service: ['parts', { show: 'work' }],
  installed: ['parts', { show: 'installed' }],
  all: ['parts', { show: 'all' }],
  chains: ['parts', { show: 'all', type: 'CHAIN' }],
  supplies: ['consumables', {}],
  history: ['records', { seg: 'changes' }],
  life: ['records', { seg: 'life' }],
}
export const inventoryTab = (tab: string | null): string => {
  const t = tab ? (OLD_INVENTORY_TABS[tab]?.[0] ?? tab) : 'parts'
  return INVENTORY_TABS.some(([k]) => k === t) ? t : 'parts'
}

// the bike page's five sections (Phase 3, DECISIONS 159); older links (?tab=incidents, maintenance, timeline)
// open the section that holds that content now
// [key, label, short label for a phone]
export const BIKE_TABS: [string, string, string][] = [
  ['overview', tr('Overview'), tr('Overview')],
  ['components', tr('Components'), tr('Parts')],
  ['rides', tr('Rides and incidents'), tr('Rides')],
  ['history', tr('Service history'), tr('History')],
  ['costs', tr('Costs'), tr('Costs')],
]
const OLD_BIKE_TABS: Record<string, string> = { incidents: 'rides', maintenance: 'history', timeline: 'history' }
export const bikeTab = (tab: string | null): string => {
  const t = tab ? (OLD_BIKE_TABS[tab] ?? tab) : 'overview'
  return BIKE_TABS.some(([k]) => k === t) ? t : 'overview'
}

// the tab a page was on is a crumb of its own (Inventory › Installed), so going back opens that tab again
// Inventory's part filter is a crumb too (Inventory › Installed › part)
const INVENTORY_SHOW: Record<string, string> = { ready: tr('Ready to install'), work: tr('Needs attention'), installed: tr('Installed'), retired: tr('Out of use'), all: tr('All parts') }
export function tabLabel(pathname: string, search: string): string | null {
  const q = new URLSearchParams(search)
  const raw = q.get('tab')
  if (pathname === '/inventory' && (!raw || raw === 'parts') && q.get('show')) return INVENTORY_SHOW[q.get('show') ?? ''] ?? null
  if (!raw) return null
  const tab = /^\/bikes\/\d+$/.test(pathname) ? bikeTab(raw) : pathname === '/inventory' ? inventoryTab(raw) : raw
  if (tab === 'overview' || (pathname === '/inventory' && tab === 'parts')) return null
  const tabs = pathname === '/inventory' ? INVENTORY_TABS : /^\/bikes\/\d+$/.test(pathname) ? BIKE_TABS : null
  return tabs?.find(([k]) => k === tab)?.[1] ?? null
}

export const isMain = (pathname: string) => pathname in MAIN

// where a page lives when it was opened directly
function home(pathname: string): string[] {
  const parts = pathname.split('/').filter(Boolean)
  const up = parts.map((_, i) => '/' + parts.slice(0, i + 1).join('/'))
  return up.filter((p) => p !== pathname && (isMain(p) || /^\/bikes\/\d+$/.test(p) || /^\/inventory\/\d+$/.test(p)))
}

const MAX = 7 // main item + 6 pages; older steps drop out of the middle

export function nextTrail(trail: string[], pathname: string, search: string): string[] {
  const here = pathname + search
  if (isMain(pathname)) return [here]
  // Settings categories are side by side, not below each other (Phase 6): always Settings › category
  if (pathname.startsWith('/settings/')) return ['/settings', here]
  const at = trail.findIndex((t) => t.split('?')[0] === pathname)
  if (at >= 0) return [...trail.slice(0, at), here] // back to a page in the trail (its tab may have changed)
  // a bike opened from any main page (Home's garage, a ride, Maintenance) lives under Bikes (Dirk 2026-12-06)
  if (/^\/bikes\/\d+$/.test(pathname) && trail.length <= 1) return ['/bikes', here]
  const up = home(pathname)
  // nothing yet, or only the main item the page lives under: the trail of where it lives
  const base = trail.length === 0 || (trail.length === 1 && trail[0].split('?')[0] === up[0] && up.length > 1) ? up.map((p, i) => (i === 0 && trail.length ? trail[0] : p)) : trail
  const next = [...base, here]
  return next.length > MAX ? [next[0], ...next.slice(next.length - MAX + 1)] : next
}

// page names, by path; shared so a crumb keeps its name after you leave the page
type Labels = Record<string, string>
const KEY = 'bikelog.crumbs'
let labels: Labels = {}
try {
  labels = JSON.parse(sessionStorage.getItem(KEY + '.labels') ?? '{}') as Labels
} catch {
  labels = {}
}
const listeners = new Set<() => void>()

function setLabels(more: Labels) {
  if (Object.entries(more).every(([k, v]) => labels[k] === v)) return
  labels = { ...labels, ...more }
  try {
    sessionStorage.setItem(KEY + '.labels', JSON.stringify(labels))
  } catch {
    /* only a convenience */
  }
  listeners.forEach((l) => l())
}

export function useLabels(): Labels {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => labels,
  )
}

// A page names itself (and, if it knows them, the pages above it) once its data has loaded.
export function useCrumb(pathname: string, label: string | null | undefined, parents?: Labels) {
  const extra = JSON.stringify(parents ?? {})
  useEffect(() => {
    if (label) setLabels({ ...(JSON.parse(extra) as Labels), [pathname]: label })
  }, [pathname, label, extra])
}

// Where a page lives when it is opened directly, once the page knows it: an installed part lives under its
// bike (Bikes › bike › Components › part) rather than under Inventory (Dirk 2026-12-07).
let homes: Record<string, string[]> = {}
export function setHome(pathname: string, steps: string[], names: Labels) {
  setLabels(names)
  if (JSON.stringify(homes[pathname]) === JSON.stringify(steps)) return
  homes = { ...homes, [pathname]: steps }
  listeners.forEach((l) => l())
}
export function useHomes(): Record<string, string[]> {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => homes,
  )
}

// The main section the current trail starts in: a part opened from a bike stays under Bikes in the menus,
// the same part opened from Inventory under Inventory (Dirk 2026-12-07)
let root = ''
export function setRoot(r: string) {
  if (r === root) return
  root = r
  listeners.forEach((l) => l())
}
export function useRoot(): string {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => root,
  )
}

export function loadTrail(): string[] {
  try {
    const t = JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
    return Array.isArray(t) ? (t as string[]) : []
  } catch {
    return []
  }
}

export function saveTrail(t: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(t))
  } catch {
    /* only a convenience */
  }
}
