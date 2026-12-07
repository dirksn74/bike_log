import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MAIN, isMain, loadTrail, nextTrail, saveTrail, setRoot, tabLabel, useHomes, useLabels } from '../crumbs'
import { tr } from '../i18n'

// shown until the page has loaded its name
function fallback(path: string): string {
  if (/\/groupset$/.test(path)) return tr('Groupset')
  if (path.startsWith('/bikes/')) return tr('Bike')
  if (path.startsWith('/inventory/')) return tr('Part')
  return '…'
}

// "Inventory › Installed › Bottom bracket": on every page below a main menu item, each step clickable.
export default function Breadcrumbs() {
  const { pathname, search } = useLocation()
  const here = pathname + search
  const labels = useLabels()
  const homes = useHomes()
  // direct = opened without a trail (a bookmark, a new tab): the page may say where it lives once loaded
  const [state, setState] = useState(() => {
    const before = loadTrail()
    return { at: here, trail: nextTrail(before, pathname, search), direct: before.length === 0 }
  })
  let trail = state.trail
  if (state.at !== here) {
    trail = nextTrail(state.trail, pathname, search)
    setState({ at: here, trail, direct: false })
    saveTrail(trail)
  } else if (state.direct && homes[pathname]) {
    trail = [...homes[pathname], here]
    setState({ at: here, trail, direct: false })
    saveTrail(trail)
  }
  const first = isMain(pathname) ? pathname : (trail[0] ?? '').split('?')[0]
  useEffect(() => setRoot(first), [first])
  if (isMain(pathname)) return null
  const crumbs: { to: string; label: string }[] = []
  for (const step of trail) {
    const [path, query = ''] = step.split('?')
    const q = query ? `?${query}` : ''
    crumbs.push({ to: path, label: MAIN[path] ?? labels[path] ?? fallback(path) })
    const tab = tabLabel(path, q)
    if (tab) crumbs.push({ to: path + q, label: tab })
  }
  return (
    <nav className="breadcrumbs" aria-label={tr('Breadcrumb')}>
      <ol>
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          return (
            <li key={`${i}-${c.to}`}>
              {last ? (
                <span aria-current="page" title={c.label}>
                  {c.label}
                </span>
              ) : (
                <Link to={c.to} title={c.label}>
                  {c.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
