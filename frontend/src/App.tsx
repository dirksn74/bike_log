import { useCallback, useEffect, useState } from 'react'
import { versionProblem } from './version'
import { HashRouter, Link, NavLink, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import Breadcrumbs from './components/Breadcrumbs'
import { useRoot } from './crumbs'
import { ConfirmHost, ErrorBox, Icon, Loading } from './components/ui'
import type { IconName } from './components/ui/Icon'
import { Ctx } from './context'
import { setTimezone } from './format'
import { useApi } from './hooks'
import { BikeDetailPage, BikesPage } from './pages/Bikes'
import { GroupsetPage } from './pages/Groupset'
import { ComponentDetailPage } from './pages/Inventory'
import InventoryPage from './pages/InventoryHome'
import { ProductPage } from './pages/Products'
import MaintenancePage from './pages/Maintenance'
import OverviewPage from './pages/Overview'
import RidesPage from './pages/Rides'
import SettingsPage from './pages/Settings'
import TodoPrintPage from './pages/TodoPrint'
import type { Meta } from './types'
import { tr, checkLanguage } from './i18n'

// Main destinations (docs/ux-redesign, decisions D-01, D-04, D-07): a top bar on wider screens, a bottom
// bar with five items on phones; Settings sits at the right of the top bar and as a gear in the phone header.
const NAV: [string, string, IconName][] = [
  ['/', tr('Home'), 'home'],
  ['/bikes', tr('Bikes'), 'bike'],
  ['/maintenance', tr('Maintenance'), 'wrench'],
  ['/rides', tr('Rides'), 'rides'],
  ['/inventory', tr('Inventory'), 'inventory'],
]

// The main section a page belongs to. A part page is shared: opened from a bike (its trail starts at Bikes)
// it belongs to Bikes, otherwise to Inventory (Dirk 2026-12-07).
function sectionPath(pathname: string, root: string): string {
  if (pathname.startsWith('/settings')) return '/settings'
  if (/^\/inventory\/\d+/.test(pathname) && root === '/bikes') return '/bikes'
  const hit = NAV.filter(([to]) => to !== '/' && pathname.startsWith(to))[0]
  return hit ? hit[0] : '/'
}

function sectionOf(pathname: string, root: string): string {
  if (pathname.startsWith('/settings')) return tr('Settings')
  if (pathname.startsWith('/todo')) return tr('To-do list')
  const at = sectionPath(pathname, root)
  return NAV.find(([to]) => to === at)?.[1] ?? tr('Home')
}

// A new page starts at the top; going back (browser back, a crumb) leaves the scroll alone so a list can put
// you back where you were (the bike's Components list does).
function ScrollReset() {
  const { pathname } = useLocation()
  const how = useNavigationType()
  useEffect(() => {
    if (how === 'PUSH') window.scrollTo(0, 0)
  }, [pathname, how])
  return null
}

function TopBar() {
  const { pathname } = useLocation()
  const root = useRoot()
  const at = sectionPath(pathname, root)
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="brand" aria-label={tr('Bike Log, home')}>
          <img src="./logo.svg" alt="" width={28} height={28} />
          <span className="brand-name">{tr('Bike Log')}</span>
        </Link>
        <span className="topbar-section" aria-hidden>
          {sectionOf(pathname, root)}
        </span>
        <nav className="topnav" aria-label={tr('Main')}>
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} aria-current={at === to ? 'page' : undefined} className={() => `navlink ${at === to ? 'active' : ''}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        {/* a page's main action on phones (Inventory's Add), so nothing floats over the content */}
        <div className="topbar-actions" id="topbar-actions" />
        <NavLink to="/settings" className={({ isActive }) => `navlink navlink-settings ${isActive ? 'active' : ''}`} aria-label={tr('Settings')}>
          <Icon name="settings" size={20} />
          <span className="navlabel">{tr('Settings')}</span>
        </NavLink>
      </div>
    </header>
  )
}

function BottomBar() {
  const { pathname } = useLocation()
  const at = sectionPath(pathname, useRoot())
  return (
    <nav className="bottombar" aria-label={tr('Main')}>
      {NAV.map(([to, label, icon]) => (
        <NavLink key={to} to={to} end={to === '/'} aria-current={at === to ? 'page' : undefined} className={() => `bottomlink ${at === to ? 'active' : ''}`}>
          <Icon name={icon} size={22} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default function App() {
  const meta = useApi<Meta>('/meta')
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const toast = useCallback((m: string) => setToastMsg(m), [])
  useEffect(() => {
    if (!toastMsg) return
    const t = setTimeout(() => setToastMsg(null), 5000)
    return () => clearTimeout(t)
  }, [toastMsg])
  useEffect(() => {
    if (meta.data) setTimezone(meta.data.settings.timezone)
    if (meta.data) checkLanguage(meta.data.settings.language)
  }, [meta.data])

  if (meta.loading && !meta.data)
    return (
      <div className="boot">
        <Loading what={tr('Starting Bike Log')} />
      </div>
    )
  if (!meta.data)
    return (
      <div className="boot">
        <ErrorBox error={meta.error ?? tr('No data')} onRetry={meta.reload} />
      </div>
    )
  return (
    <Ctx.Provider value={{ meta: meta.data, reloadMeta: meta.reload, toast }}>
      <HashRouter>
        <div className="shell">
          <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>
            {tr('Skip to content')}
          </a>
          <TopBar />
          <main className="main" id="main" tabIndex={-1}>
            {versionProblem(meta.data) && (
              <div className="banner banner-danger" role="alert">
                <Icon name="warning" size={18} />
                <span>{versionProblem(meta.data)}</span>
              </div>
            )}
            {meta.data.demo && (
              <div className="banner" role="status">
                <Icon name="info" size={18} />
                <span>{tr('Demo mode: sample data in a separate demo database. Your own data is not touched.')}</span>
              </div>
            )}
            {meta.data.sample && !meta.data.demo && (
              <div className="banner" role="status">
                <Icon name="info" size={18} />
                <span>
                  <strong>{tr('Sample data.')}</strong> {tr('Two made-up bikes to look around.')}{' '}
                  <Link to="/settings/start-over">{tr('Start with your own bikes')}</Link>
                </span>
              </div>
            )}
            <ScrollReset />
            <Breadcrumbs />
            <Routes>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/bikes" element={<BikesPage />} />
              <Route path="/bikes/:id" element={<BikeDetailPage />} />
              <Route path="/bikes/:id/groupset" element={<GroupsetPage />} />
              <Route path="/maintenance" element={<MaintenancePage />} />
              <Route path="/rides" element={<RidesPage />} />
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/inventory/products/:id" element={<ProductPage />} />
              <Route path="/inventory/:id" element={<ComponentDetailPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/settings/:section" element={<SettingsPage />} />
              <Route path="/todo" element={<TodoPrintPage />} />
              <Route
                path="*"
                element={
                  <div className="state state-empty">
                    <strong>{tr('Page not found.')}</strong>
                    <Link to="/">{tr('Go to Home')}</Link>
                  </div>
                }
              />
            </Routes>
          </main>
          <BottomBar />
        </div>
        <div className="toast-region" role="status" aria-live="polite">
          {toastMsg && (
            <div className="toast" onClick={() => setToastMsg(null)}>
              {toastMsg}
            </div>
          )}
        </div>
        <ConfirmHost />
      </HashRouter>
    </Ctx.Provider>
  )
}
