import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, newOpId } from '../api'
import FilterBar, { type FilterGroup } from '../components/FilterBar'
import PartLife from '../components/PartLife'
import ProductImport from '../components/ProductImport'
import { Empty, ErrorBox, Field, FormError, Icon, Loading, Sheet } from '../components/ui'
import { Help } from '../components/ui/Help'
import { MoreMenu } from '../components/ui/MoreMenu'
import { confirmAction } from '../components/ui/confirm'
import { useApp } from '../context'
import { INVENTORY_TABS, OLD_INVENTORY_TABS, inventoryTab } from '../crumbs'
import { datesIn, euro, km, usageText, when } from '../format'
import { useApi, useIsPhone } from '../hooks'
import { locale, tr, trn, unitWord } from '../i18n'
import type { ComponentSummary, ShoppingItem, ShoppingListItem } from '../types'
import { AddStockForm, ComponentForm, Compat, InstallFromStock, type InventoryView, type ItemRow, Sessions, type StockLine, StockTxnForm } from './Inventory'
import { groupRows, productName, SUPPLY_KINDS } from './inventoryData'
import { type Product, ProductList } from './Products'

/**
 * Inventory as a personal workshop (UX phase 5, DECISIONS 162): four sections.
 * Spare parts: physical parts (each with its own km and history) filtered by state, plus counted stock
 * (tubes, quick links: a number, no km). Consumables: wax, sealant, fluid as amounts. Shopping list.
 * Products and records: products, what happened to parts, part life, changes that can be undone.
 */

type Scope = 'spares' | 'ready' | 'work' | 'installed' | 'retired' | 'all'
type Readiness = 'READY' | 'UNKNOWN' | 'PREP' | 'REPAIR' | 'AWAY' | 'WORN' | 'INSTALLED' | 'RETIRED'
export interface PartRow extends ItemRow {
  prior_usage?: string
  status?: string
  product_id?: number | null
}

/** What a part needs before it can go on a bike, from the backend's state and readiness only. A spare whose
 * history is unknown is not called ready: nobody confirmed its condition. Ready never means "fits any bike". */
function readinessOf(r: PartRow): Readiness {
  if (r.state === 'INSTALLED') return 'INSTALLED'
  if (!['NEW_SPARE', 'USED_SPARE', 'AWAITING_SERVICE'].includes(r.state)) return 'RETIRED'
  // sent to a shop: the location says "Away for repair (at …) since …" instead of "Awaiting inspection or repair"
  if (r.readiness === 'NEEDS_REPAIR') return r.location.text !== tr('Awaiting inspection or repair') ? 'AWAY' : 'REPAIR'
  if (r.readiness === 'NEEDS_PREPARATION') return 'PREP'
  if (r.readiness === 'WORN') return 'WORN'
  if (r.prior_usage === 'UNKNOWN' && r.usage.total_km === 0) return 'UNKNOWN'
  return 'READY'
}
const READY_LABEL = (r: PartRow, x: Readiness): [string, 'good' | 'warn' | 'bad' | 'info' | 'neutral'] =>
  ({
    READY: [tr('Ready to install'), 'good'],
    UNKNOWN: [tr('Condition unknown'), 'neutral'],
    PREP: [r.component_type === 'CHAIN' ? tr('Needs hot wax') : tr('Needs preparation'), 'warn'],
    REPAIR: [tr('Needs repair'), 'bad'],
    AWAY: [tr('Away for repair'), 'warn'],
    WORN: [tr('Worn'), 'bad'],
    INSTALLED: [tr('Installed'), 'info'],
    RETIRED: [tr('Out of use'), 'neutral'],
  })[x] as [string, 'good' | 'warn' | 'bad' | 'info' | 'neutral']

function detailOf(r: PartRow, x: Readiness): string {
  if (x === 'INSTALLED' || x === 'RETIRED' || x === 'AWAY' || x === 'REPAIR') return datesIn(r.location.text)
  if (x === 'UNKNOWN') return tr('history not recorded: check it before installing')
  if (x === 'READY') return r.condition === 'NEW' ? tr('new, unused') : tr('used')
  return datesIn(r.readiness_text)
}

const SCOPE: Record<Scope, (x: Readiness) => boolean> = {
  spares: (x) => !['INSTALLED', 'RETIRED'].includes(x),
  ready: (x) => x === 'READY',
  work: (x) => ['PREP', 'REPAIR', 'AWAY', 'WORN', 'UNKNOWN'].includes(x),
  installed: (x) => x === 'INSTALLED',
  retired: (x) => x === 'RETIRED',
  all: () => true,
}

/** The one button a row offers, by state; the rest is in ⋯ (and every action opens the part's own page). */
function mainAction(r: PartRow, x: Readiness): [string, string] | null {
  if (x === 'READY' || x === 'UNKNOWN') return [tr('Install…'), 'install']
  if (x === 'PREP') return r.component_type === 'CHAIN' ? [tr('Hot wax…'), 'log&action=WAX_HOT'] : [tr('Record maintenance…'), 'log']
  if (x === 'AWAY') return [tr('Back from repair…'), 'back']
  if (x === 'REPAIR') return [tr('Change status…'), 'disposition']
  if (x === 'WORN') return [tr('Retire…'), 'retire']
  return null
}

function PartMenu({ r, x }: { r: PartRow; x: Readiness }) {
  const nav = useNavigate()
  const go = (d: string) => nav(`/inventory/${r.id}?do=${d}`)
  const spare = !['INSTALLED', 'RETIRED'].includes(x)
  return (
    <MoreMenu label={tr('More for {name}', { name: r.label })}>
      <button type="button" role="menuitem" onClick={() => nav(`/inventory/${r.id}`)}>
        {tr('Open part')}
      </button>
      {spare && x !== 'AWAY' && (
        <button type="button" role="menuitem" onClick={() => go('install')}>
          {tr('Install on a bike…')}
        </button>
      )}
      {x !== 'RETIRED' && (
        <button type="button" role="menuitem" onClick={() => go('log')}>
          {tr('Record maintenance…')}
        </button>
      )}
      {spare && x !== 'AWAY' && (
        <button type="button" role="menuitem" onClick={() => go('sendout')}>
          {tr('Send away for repair…')}
        </button>
      )}
      {spare && (
        <button type="button" role="menuitem" onClick={() => go('disposition')}>
          {tr('Change status')}
        </button>
      )}
      <span className="menu-sep" />
      <button type="button" role="menuitem" onClick={() => go('details')}>
        {tr('Edit details')}
      </button>
      {x !== 'RETIRED' && (
        <button type="button" role="menuitem" className="menu-danger" onClick={() => go('retire')}>
          {tr('Retire…')}
        </button>
      )}
    </MoreMenu>
  )
}

function ReadyCell({ r, x }: { r: PartRow; x: Readiness }) {
  const [label, tone] = READY_LABEL(r, x)
  return (
    <>
      <span className={`st st-${tone}`}>{label}</span>
      <span className="sub">{detailOf(r, x)}</span>
    </>
  )
}

function PartRows({ rows, phone }: { rows: PartRow[]; phone: boolean }) {
  const nav = useNavigate()
  const groups = groupRows(rows)
  if (phone)
    return (
      <ul className="inv-list">
        {groups.map((g) => {
          const r = g[0]
          const x = readinessOf(r)
          const [label, tone] = READY_LABEL(r, x)
          const d = detailOf(r, x)
          return (
            <li key={r.id}>
              <Link to={`/inventory/${r.id}`} className="inv-item">
                <span className="inv-name">{g.length > 1 ? tr('{n} × {label}', { n: g.length, label: r.label }) : r.label}</span>
                <span className="inv-meta">
                  <span className={`st st-${tone}`}>{label}</span>
                  {d && ` · ${d}`}
                </span>
                <span className="inv-meta">
                  {[r.product, x === 'INSTALLED' ? null : km(r.usage.total_km, 0), r.storage_location].filter(Boolean).join(' · ')}
                </span>
                <Icon name="chevronRight" size={18} />
              </Link>
            </li>
          )
        })}
      </ul>
    )
  return (
    <table className="table inv-table">
      <thead>
        <tr>
          <th>{tr('Part')}</th>
          <th>{tr('Type')}</th>
          <th>{tr('State')}</th>
          <th className="num">{tr('Lifetime')}</th>
          <th>{tr('Stored at')}</th>
          <th aria-label={tr('Actions')} />
        </tr>
      </thead>
      <tbody>
        {groups.map((g) => {
          const r = g[0]
          const x = readinessOf(r)
          const act = mainAction(r, x)
          return (
            <tr key={r.id} className={x === 'RETIRED' ? 'excluded' : ''}>
              <td>
                {g.length > 1 ? <strong>{tr('{n} × {label}', { n: g.length, label: r.label })}</strong> : (
                  <Link to={`/inventory/${r.id}`}>
                    <strong>{r.label}</strong>
                  </Link>
                )}
                <span className="sub">
                  {r.product ?? tr('no product linked')}
                  <Compat rows={r.compatibility} />
                </span>
                {g.length > 1 && (
                  <details className="small">
                    <summary>{tr('Show each one')}</summary>
                    {g.map((p, i) => (
                      <span key={p.id}>
                        {i > 0 && ' · '}
                        <Link to={`/inventory/${p.id}`}>{`#${i + 1}`}</Link>
                      </span>
                    ))}
                  </details>
                )}
              </td>
              <td>{r.type_name}</td>
              <td>
                <ReadyCell r={r} x={x} />
              </td>
              <td className="num">
                {usageText(r.usage)}
                {g.length > 1 && <span className="sub">{tr('each')}</span>}
              </td>
              <td>{r.storage_location ?? '—'}</td>
              <td className="act">
                {act && g.length === 1 && (
                  <button className="btn btn-small" onClick={() => nav(`/inventory/${r.id}?do=${act[1]}`)}>
                    {act[0]}
                  </button>
                )}
                {g.length === 1 && <PartMenu r={r} x={x} />}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const qtyText = (l: StockLine) =>
  l.stock ? `${l.stock.known ? '' : '≈ '}${l.stock.qty.toLocaleString(locale)} ${l.tracking_mode === 'COUNTED' ? unitWord(l.unit, l.stock.qty) : l.unit}` : null

function StockMenu({ l, open }: { l: StockLine; open: (s: StockSheet) => void }) {
  return (
    <MoreMenu label={tr('More for {name}', { name: l.name })}>
      <button type="button" role="menuitem" onClick={() => open({ txn: l, kind: 'PURCHASE' })}>
        {tr('Bought…')}
      </button>
      {l.tracking_mode === 'BULK' && (
        <button type="button" role="menuitem" onClick={() => open({ txn: l, kind: 'USE' })}>
          {tr('Used…')}
        </button>
      )}
      <button type="button" role="menuitem" onClick={() => open({ txn: l, kind: 'ADJUST' })}>
        {tr('Correct the count…')}
      </button>
      <button type="button" role="menuitem" onClick={() => open({ txn: l, kind: 'RETURN' })}>
        {tr('Returned to shop…')}
      </button>
      <span className="menu-sep" />
      <button type="button" role="menuitem" onClick={() => open({ edit: l })}>
        {tr('Edit…')}
      </button>
    </MoreMenu>
  )
}

type PartPreset = { maker?: string | null; model?: string; qty?: number; shoppingItem?: number }
type StockSheet = { txn: StockLine; kind: string; qty?: number; shoppingItem?: number } | { install: StockLine } | { edit: StockLine }

function StockSheets({ sheet, close, done }: { sheet: StockSheet | null; close: () => void; done: (m: string) => void }) {
  if (!sheet) return null
  if ('txn' in sheet)
    return (
      <Sheet title={sheet.txn.name} onClose={close}>
        <StockTxnForm line={sheet.txn} kind={sheet.kind} qty={sheet.qty} shoppingItem={sheet.shoppingItem} onDone={done} />
      </Sheet>
    )
  if ('install' in sheet)
    return (
      <Sheet title={tr('Install from stock · {name}', { name: sheet.install.name })} onClose={close}>
        <InstallFromStock line={sheet.install} onDone={done} />
      </Sheet>
    )
  return (
    <Sheet title={tr('Edit {name}', { name: sheet.edit.name })} onClose={close}>
      <EditStockLine line={sheet.edit} onDone={done} />
    </Sheet>
  )
}

/** Name, place and minimum of a stock line (PATCH /consumables/{id}); the count itself changes only through
 * Bought / Used / Correct the count, so every change stays in its history. */
function EditStockLine({ line, onDone }: { line: StockLine; onDone: (m: string) => void }) {
  const [f, setF] = useState({ name: line.name, location: line.storage_location ?? '', min: line.min_stock === null ? '' : line.min_stock.toLocaleString(locale, { useGrouping: false }) })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function save() {
    setErr(null)
    const min = f.min.trim() === '' ? null : Number(f.min.replace(',', '.'))
    if (min !== null && (Number.isNaN(min) || min < 0)) return setErr(tr('Minimum: enter a number, or leave it empty'))
    setBusy(true)
    try {
      await api.patch(`/consumables/${line.id}`, { name: f.name.trim() || line.name, storage_location: f.location.trim() || null, min_stock: min })
      onDone(tr('Saved.'))
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <Field label={tr('Name')}>
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <div className="row">
        <Field label={tr('Storage location (optional)')}>
          <input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
        </Field>
        <Field label={tr('Minimum stock (optional)')} hint={tr('Below this, it goes on the shopping list.')}>
          <input inputMode="decimal" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} />
        </Field>
      </div>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy} onClick={save}>
          {busy ? tr('Saving…') : tr('Save changes')}
        </button>
      </div>
    </div>
  )
}

function CountedStock({ lines, phone, open }: { lines: StockLine[]; phone: boolean; open: (s: StockSheet) => void }) {
  if (!lines.length) return null
  const main = (l: StockLine) =>
    l.component_type && (l.stock?.qty ?? 0) >= 1 ? (
      <button className="btn btn-small" onClick={() => open({ install: l })}>
        {tr('Install one…')}
      </button>
    ) : (
      <button className="btn btn-small" onClick={() => open({ txn: l, kind: 'PURCHASE' })}>
        {tr('Bought…')}
      </button>
    )
  const qty = (l: StockLine) => {
    const q = qtyText(l)
    return q ? <span className="qty">{q}</span> : <span className="qty qty-unknown">{tr('amount not tracked')}</span>
  }
  const minText = (l: StockLine) => [l.min_stock !== null ? tr('minimum {n}', { n: l.min_stock.toLocaleString(locale) }) : null, l.individual_spares.length ? trn('+ {n} individual spare', '+ {n} individual spares', l.individual_spares.length) : null].filter(Boolean).join(' · ')
  return (
    <section className="inv-counted" aria-label={tr('Counted stock')}>
      <h3 className="inv-group">
        {tr('Counted stock')} <span className="muted">{lines.length}</span>
        <Help>{tr('A number per product, no km per piece. Installing one makes it an individual part with its own km.')}</Help>
      </h3>
      {phone ? (
        <ul className="inv-list">
          {lines.map((l) => (
            <li key={l.id}>
              <div className="inv-item">
                <span className="inv-name">{l.name}</span>
                <span className="inv-meta">
                  {qty(l)}
                  {l.low && <span className="low"> · {tr('below minimum')}</span>}
                  {minText(l) && ` · ${minText(l)}`}
                  {l.storage_location && ` · ${l.storage_location}`}
                </span>
                <span className="inv-acts">
                  {main(l)}
                  <StockMenu l={l} open={open} />
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <table className="table inv-table">
          <tbody>
            {lines.map((l) => (
              <tr key={l.id}>
                <td>
                  <strong>{l.name}</strong>
                  <span className="sub">
                    {l.product ?? (l.component_type ? tr('no product linked') : tr('counted item'))}
                    <Compat rows={l.compatibility} />
                  </span>
                </td>
                <td>
                  {qty(l)}
                  <span className="sub">
                    {l.low ? <span className="low">{tr('below minimum')}</span> : null}
                    {l.low && minText(l) ? ' · ' : ''}
                    {minText(l)}
                  </span>
                </td>
                <td className="small muted">{[l.purchases ? trn('bought {n} time', 'bought {n} times', l.purchases) : null, l.spent_cents ? euro(l.spent_cents) : null].filter(Boolean).join(' · ')}</td>
                <td>{l.storage_location ?? '—'}</td>
                <td className="act">
                  {main(l)}
                  <StockMenu l={l} open={open} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

function SpareParts({ view, parts, params, set, phone, open }: { view: InventoryView; parts: ComponentSummary[] | null; params: URLSearchParams; set: (p: Record<string, string>) => void; phone: boolean; open: (s: StockSheet) => void }) {
  const scope = (params.get('show') as Scope) || 'spares'
  const type = params.get('type') ?? ''
  const sort = params.get('sort') ?? 'state'
  const [q, setQ] = useState(params.get('q') ?? '')
  const extra = useMemo(() => new Map((parts ?? []).map((c) => [c.id, c])), [parts])
  const all: PartRow[] = useMemo(() => {
    const seen = new Set<number>()
    const out: PartRow[] = []
    for (const r of [...view.available, ...view.needs_service, ...view.installed, ...view.out_of_use]) {
      if (seen.has(r.id)) continue
      seen.add(r.id)
      const c = extra.get(r.id)
      out.push({ ...r, prior_usage: c?.prior_usage, status: c?.status, product_id: c?.product_id })
    }
    return out
  }, [view, extra])
  const needle = q.trim().toLowerCase()
  const hit = (r: PartRow) => !needle || `${r.label} ${r.product ?? ''} ${r.type_name} ${r.storage_location ?? ''} ${r.location.text}`.toLowerCase().includes(needle)
  const typed = all.filter((r) => (!type || r.component_type === type) && hit(r))
  const count = (s: Scope) => typed.filter((r) => SCOPE[s](readinessOf(r))).length
  const ORDER: Readiness[] = ['READY', 'UNKNOWN', 'PREP', 'AWAY', 'REPAIR', 'WORN', 'INSTALLED', 'RETIRED']
  const shown = typed
    .filter((r) => SCOPE[scope](readinessOf(r)))
    .sort((a, b) =>
      sort === 'name' ? a.label.localeCompare(b.label) : sort === 'km' ? b.usage.total_km - a.usage.total_km : sort === 'type' ? a.type_name.localeCompare(b.type_name) || a.label.localeCompare(b.label) : ORDER.indexOf(readinessOf(a)) - ORDER.indexOf(readinessOf(b)) || a.type_name.localeCompare(b.type_name) || a.label.localeCompare(b.label),
    )
  const lines = view.stock.filter((l) => (!type || l.component_type === type) && (!needle || `${l.name} ${l.product ?? ''} ${l.storage_location ?? ''}`.toLowerCase().includes(needle)))
  const showLines = scope === 'spares' || scope === 'all'
  const types = Array.from(new Map(all.map((r) => [r.component_type, r.type_name])).entries()).sort((a, b) => a[1].localeCompare(b[1]))
  const setParam = (k: string, v: string, dflt: string) => {
    const p = Object.fromEntries(params.entries())
    if (v === dflt) delete p[k]
    else p[k] = v
    set(p)
  }
  const filterGroups: FilterGroup[] = [
            {
              id: 'show',
              label: tr('Show'),
              value: scope,
              onChange: (k) => setParam('show', k, 'spares'),
              options: [
                { key: 'spares', label: tr('Spares'), count: count('spares') },
                { key: 'ready', label: tr('Ready to install'), count: count('ready') },
                { key: 'work', label: tr('Needs attention'), count: count('work') },
                { key: 'installed', label: tr('Installed'), count: count('installed') },
                { key: 'retired', label: tr('Out of use'), count: count('retired') },
                { key: 'all', label: tr('All parts'), count: count('all') },
              ],
            },
            { id: 'type', label: tr('Type'), select: true, value: type, onChange: (k) => setParam('type', k, ''), options: [{ key: '', label: tr('All types') }, ...types.map(([k, l]) => ({ key: k, label: l }))] },
            { id: 'sort', label: tr('Sort'), select: true, value: sort, onChange: (k) => setParam('sort', k, 'state'), options: [{ key: 'state', label: tr('Sort: state') }, { key: 'type', label: tr('Sort: type') }, { key: 'name', label: tr('Sort: name') }, { key: 'km', label: tr('Sort: most km') }] },
          ]
  const activeFilters = filterGroups.filter((g) => g.id !== 'sort' && g.value !== g.options[0].key)
  return (
    <>
      <div className="inv-tools">
        <label className="inv-search">
          <Icon name="search" size={18} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Search spare parts …')} aria-label={tr('Search spare parts …')} />
        </label>
        <FilterBar compact={phone} groups={filterGroups} />
      </div>
      {phone && activeFilters.length > 0 && (
        <p className="inv-active">
          <span className="muted">{tr('Showing:')}</span> <strong>{activeFilters.map((g) => g.options.find((o) => o.key === g.value)?.label).join(' · ')}</strong>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => set({})}>
            {tr('Show all spares')}
          </button>
        </p>
      )}
      {shown.length === 0 && !(showLines && lines.length) ? (
        all.length === 0 && view.stock.length === 0 ? (
          <Empty title={tr('No parts yet')}>{tr('Parts you buy for later, or take off a bike and keep, appear here with their km and history. Counted things like tubes appear here too.')}</Empty>
        ) : (
          <Empty title={tr('Nothing matches')}>{tr('Try another filter or clear the search.')}</Empty>
        )
      ) : (
        <>
          {shown.length > 0 && (
            <>
              <h3 className="inv-group">
                {tr('Individual parts')} <span className="muted">{shown.length}</span>
                <Help>{tr('Each physical part keeps its own km and history. “Ready to install” means stored and prepared; whether it fits a bike is checked when you install it. An unknown condition is never “ready”.')}</Help>
              </h3>
              <PartRows rows={shown} phone={phone} />
            </>
          )}
          {showLines && <CountedStock lines={lines} phone={phone} open={open} />}
        </>
      )}
    </>
  )
}

function Consumables({ lines, phone, open }: { lines: StockLine[]; phone: boolean; open: (s: StockSheet) => void }) {
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const shown = lines.filter((l) => !needle || `${l.name} ${SUPPLY_KINDS[l.kind] ?? ''} ${l.storage_location ?? ''}`.toLowerCase().includes(needle))
  const qty = (l: StockLine) => {
    const t = qtyText(l)
    return t ? <span className="qty">{t}</span> : <span className="qty qty-unknown">{tr('amount not tracked')}</span>
  }
  const use = (l: StockLine) => [l.purchases ? trn('bought {n} time', 'bought {n} times', l.purchases) : null, trn('used in {n} job', 'used in {n} jobs', l.uses), l.spent_cents ? tr('{amount} spent', { amount: euro(l.spent_cents) }) : null].filter(Boolean).join(' · ')
  return (
    <>
      <p className="small muted inv-intro">
        {tr('Amounts, not parts.')}
        <Help>{tr('Wax, sealant, brake fluid and grease are amounts, not parts. “Amount not tracked” is not zero: nothing is suggested until you count it once.')}</Help>
      </p>
      {lines.length > 3 && (
        <div className="inv-tools">
          <label className="inv-search">
            <Icon name="search" size={18} />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Search consumables …')} aria-label={tr('Search consumables …')} />
          </label>
        </div>
      )}
      {lines.length === 0 ? (
        <Empty title={tr('No consumables yet')}>{tr('Add your chain wax, sealant or brake fluid with Add → Consumable.')}</Empty>
      ) : phone ? (
        <ul className="inv-list">
          {shown.map((l) => (
            <li key={l.id}>
              <div className="inv-item">
                <span className="inv-name">{l.name}</span>
                <span className="inv-meta">
                  {qty(l)} · {SUPPLY_KINDS[l.kind] ?? l.kind}
                  {l.low && <span className="low"> · {tr('below minimum')}</span>}
                </span>
                <span className="inv-meta">{use(l)}</span>
                <span className="inv-acts">
                  <button className="btn btn-small" onClick={() => open({ txn: l, kind: 'USE' })}>
                    {tr('Used…')}
                  </button>
                  <StockMenu l={l} open={open} />
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <table className="table inv-table">
          <thead>
            <tr>
              <th>{tr('Consumable')}</th>
              <th className="hide-tablet">{tr('Kind')}</th>
              <th>{tr('At home')}</th>
              <th>{tr('Use and cost')}</th>
              <th className="hide-tablet">{tr('Minimum')}</th>
              <th aria-label={tr('Actions')} />
            </tr>
          </thead>
          <tbody>
            {shown.map((l) => (
              <tr key={l.id}>
                <td>
                  <strong>{l.name}</strong>
                  {l.storage_location && <span className="sub">{l.storage_location}</span>}
                </td>
                <td className="hide-tablet">{SUPPLY_KINDS[l.kind] ?? l.kind}</td>
                <td>
                  {qty(l)}
                  {l.stock && !l.stock.known && <span className="sub">{tr('some uses not measured')}</span>}
                  {l.low && <span className="sub low">{tr('below minimum')}</span>}
                </td>
                <td className="small">{use(l)}</td>
                <td className="small hide-tablet">{l.min_stock !== null ? `${l.min_stock.toLocaleString(locale)} ${unitWord(l.unit, l.min_stock)}` : <span className="muted">{tr('none')}</span>}</td>
                <td className="act">
                  <button className="btn btn-small hide-tablet" onClick={() => open({ txn: l, kind: 'PURCHASE' })}>
                    {tr('Bought…')}
                  </button>
                  <button className="btn btn-small" onClick={() => open({ txn: l, kind: 'USE' })}>
                    {tr('Used…')}
                  </button>
                  <StockMenu l={l} open={open} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

/** Add or edit an item of your own list: what, how many, optional product, notes (DECISIONS 164). */
function ShoppingItemForm({ item, preset, onDone }: { item?: ShoppingListItem; preset?: { product_id?: number | null; consumable_id?: number | null; component_type?: string; description?: string; qty?: number }; onDone: (m: string) => void }) {
  const products = useApi<Product[]>('/products')
  const [f, setF] = useState({ description: item?.description ?? preset?.description ?? '', qty: (item?.qty ?? preset?.qty ?? 1).toLocaleString(locale, { useGrouping: false }), product: String(item?.product_id ?? preset?.product_id ?? ''), notes: item?.notes ?? '' })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [opId] = useState(newOpId)
  async function save() {
    if (busy) return
    setErr(null)
    const qty = Number(f.qty.replace(',', '.'))
    if (!(qty > 0)) return setErr(tr('Quantity: a number above 0'))
    const product_id = f.product ? Number(f.product) : null
    if (!f.description.trim() && !product_id && !preset?.consumable_id) return setErr(tr('Say what to buy'))
    setBusy(true)
    try {
      if (item) await api.patch(`/shopping-items/${item.id}`, { description: f.description.trim() || item.description, qty, product_id, notes: f.notes.trim() || null })
      else await api.post('/shopping-items', { description: f.description.trim() || null, qty, product_id, consumable_id: preset?.consumable_id ?? null, component_type: product_id ? null : preset?.component_type ?? null, notes: f.notes.trim() || null }, opId)
      onDone(item ? tr('Saved.') : tr('Added to your shopping list.'))
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const list = [...(products.data ?? [])].sort((a, b) => productName(a).localeCompare(productName(b)))
  return (
    <div className="form">
      <Field label={tr('What to buy')} hint={tr('Leave it empty when you pick a product: its name is used.')}>
        <input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder={tr('e.g. bar tape, chain checker')} />
      </Field>
      <div className="row">
        <Field label={tr('How many?')}>
          <input inputMode="decimal" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} />
        </Field>
        <Field label={tr('Product (optional)')}>
          <select value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })}>
            <option value="">{tr('— none —')}</option>
            {list.map((p) => (
              <option key={p.id} value={p.id}>
                {productName(p)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={tr('Notes (optional)')}>
        <textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder={tr('shop, size, link …')} />
      </Field>
      <p className="small muted">{tr('Ordering does not add anything to the inventory. When it arrives, “Bought…” records the purchase once.')}</p>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy} onClick={save}>
          {busy ? tr('Saving…') : item ? tr('Save item') : tr('Add to list')}
        </button>
      </div>
    </div>
  )
}

const itemStatus = (st: ShoppingListItem['status']): [string, string] => {
  if (st === 'ORDERED') return [tr('Ordered, on its way'), 'st-info']
  if (st === 'PURCHASED') return [tr('Received'), 'st-good']
  return [tr('To buy'), 'st-warn']
}

function sourceText(s: ShoppingItem): string {
  if (s.source === 'PRODUCT') return tr('from the minimum of this product')
  if (s.also === 'PRODUCT') return tr('from the minimums of this stock line and its product (the larger one)')
  if (s.consumable_id) return tr('from the minimum of this stock line')
  return tr('from Settings → Workshop and inventory')
}

type ShopSheet = { add: Parameters<typeof ShoppingItemForm>[0]['preset'] | null } | { edit: ShoppingListItem }

function ShoppingList({ view, open, addPart, sheet, onChange }: { view: InventoryView; open: (s: StockSheet) => void; addPart: (type?: string, preset?: PartPreset) => void; sheet: (s: ShopSheet) => void; onChange: (m: string) => void }) {
  const lines = [...view.stock, ...view.supplies]
  const near = lines.filter((l) => !l.low && l.min_stock !== null && l.available_total !== null && l.available_total <= l.min_stock)
  const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)
  const bought = view.sessions.filter((w) => !w.undone_at && w.title === 'Purchase' && w.performed_at.slice(0, 10) >= since)
  const mine = view.shopping_items.filter((i) => i.status !== 'PURCHASED')
  const doneItems = view.shopping_items.filter((i) => i.status === 'PURCHASED')
  const [busy, setBusy] = useState<number | null>(null)
  const phone = useIsPhone()
  async function move(i: ShoppingListItem, status: ShoppingListItem['status'], msg: string) {
    if (busy) return
    setBusy(i.id)
    try {
      await api.patch(`/shopping-items/${i.id}`, { status })
      onChange(msg)
    } catch (e) {
      onChange((e as Error).message)
    } finally {
      setBusy(null)
    }
  }
  async function remove(i: ShoppingListItem) {
    if (!(await confirmAction({ title: tr('Remove {name} from the list?', { name: i.description }), confirmLabel: tr('Remove'), danger: true }))) return
    await api.del(`/shopping-items/${i.id}`)
    onChange(tr('Removed from your shopping list.'))
  }
  function receive(i: ShoppingListItem) {
    const line = i.consumable_id ? lines.find((l) => l.id === i.consumable_id) : undefined
    if (line) return open({ txn: line, kind: 'PURCHASE', qty: i.qty, shoppingItem: i.id })
    if (i.product_id) return addPart(i.component_type ?? undefined, { maker: i.maker, model: i.model ?? undefined, qty: Math.max(1, Math.round(i.qty)), shoppingItem: i.id })
    return move(i, 'PURCHASED', i.status === 'ORDERED' ? tr('{name} received.', { name: i.description }) : tr('{name} bought.', { name: i.description }))
  }
  return (
    <>
      <section className="card shop-mine">
        <header className="card-head">
          <h2>
            {tr('Your list')} {mine.length > 0 && <span className="count">{mine.length}</span>}
          </h2>
        </header>
        {mine.length === 0 ? (
          <p className="small muted">{tr('Nothing on your own list yet. Add → Item to buy, or “Put on my list” on a suggestion.')}</p>
        ) : (
          <ul className="inv-list inv-list-plain">
            {mine.map((i) => {
              const [label, tone] = itemStatus(i.status)
              return (
                <li key={i.id}>
                  <div className="inv-item">
                    <span className="inv-name">
                      {i.product_id ? <Link to={`/inventory/products/${i.product_id}`}>{i.description}</Link> : i.description}
                      <span className="muted"> · {i.qty.toLocaleString(locale)}×</span>
                    </span>
                    <span className="inv-meta">
                      <span className={`st ${tone}`}>{label}</span>
                      {i.status === 'ORDERED' && i.ordered_on ? ` ${tr('on {date}', { date: when(i.ordered_on) })}` : ''}
                      {i.notes ? ` · ${i.notes}` : ''}
                    </span>
                    <span className="inv-acts">
                      <button className="btn btn-small btn-log" disabled={busy === i.id} onClick={() => receive(i)} title={tr('Records the purchase and adds it to the inventory, once')}>
                        {i.status === 'ORDERED' ? tr('Received…') : tr('Bought…')}
                      </button>
                      <MoreMenu label={tr('More for {name}', { name: i.description })}>
                        {i.status === 'TO_BUY' ? (
                          <button type="button" role="menuitem" onClick={() => move(i, 'ORDERED', tr('{name} marked as ordered.', { name: i.description }))}>
                            {tr('Ordered (adds nothing yet)')}
                          </button>
                        ) : (
                          <button type="button" role="menuitem" onClick={() => move(i, 'TO_BUY', tr('{name} is back on To buy.', { name: i.description }))}>
                            {tr('Cancel order (back to To buy)')}
                          </button>
                        )}
                        {(i.consumable_id || i.product_id) && (
                          <button type="button" role="menuitem" onClick={() => move(i, 'PURCHASED', tr('{name} ticked off; nothing added to the inventory.', { name: i.description }))}>
                            {tr('Done, nothing to add to the inventory')}
                          </button>
                        )}
                        <button type="button" role="menuitem" onClick={() => sheet({ edit: i })}>
                          {tr('Edit…')}
                        </button>
                        <button type="button" role="menuitem" className="danger" onClick={() => remove(i)}>
                          {tr('Remove from list')}
                        </button>
                      </MoreMenu>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      <section className="card shop-suggest">
        <header className="card-head">
          <h2>
            {phone ? tr('Suggested') : tr('Suggested from your minimums')} <span className="tag tag-auto">{tr('automatic')}</span>
            <Help>{tr('Worked out from the minimums you set (product, stock line, part type); where they overlap you are asked once. The app orders nothing. Bought… or Received… records the purchase once: a stock line counts up, a part opens Add part.')}</Help> {view.shopping_list.length > 0 && <span className="count count-bad">{view.shopping_list.length}</span>}
          </h2>
          <div className="card-actions">
            <Link to="/settings/workshop" className="small">
              {phone ? tr('Minimums') : tr('Change minimums')}
            </Link>
          </div>
        </header>
        {view.shopping_list.length === 0 ? (
          <Empty title={tr('Nothing below minimum')}>{tr('Set a minimum on a stock line (⋯ → Edit), on a product page, or under Settings → Workshop and inventory.')}</Empty>
        ) : (
          <ul className="inv-list inv-list-plain">
            {view.shopping_list.map((s) => {
              const line = s.consumable_id ? lines.find((l) => l.id === s.consumable_id) : undefined
              return (
                <li key={`${s.source ?? ''}${s.consumable_id ?? s.product_id ?? s.component_type}`}>
                  <div className="inv-item">
                    <span className="inv-name">
                      {s.source === 'PRODUCT' && s.product_id ? <Link to={`/inventory/products/${s.product_id}`}>{s.name}</Link> : s.name}
                    </span>
                    <span className="inv-meta">{datesIn(s.text)}</span>
                    {s.on_list ? <span className="inv-meta">{tr('{n} already on your list, {more} more suggested', { n: s.on_list.toLocaleString(locale), more: s.suggested_qty.toLocaleString(locale) })}</span> : null}
                    <span className="inv-meta muted">{sourceText(s)}</span>
                    <span className="inv-acts">
                      <button className="btn btn-small btn-log" onClick={() => (line ? open({ txn: line, kind: 'PURCHASE', qty: s.suggested_qty }) : addPart(s.component_type, s.source === 'PRODUCT' ? { maker: s.maker, model: s.model, qty: s.suggested_qty } : undefined))}>
                        {tr('Bought…')}
                      </button>
                      <MoreMenu label={tr('More for {name}', { name: s.name })}>
                        <button type="button" role="menuitem" onClick={() => sheet({ add: { product_id: s.product_id, consumable_id: s.consumable_id, component_type: s.component_type, description: s.product_id || s.consumable_id ? '' : s.name, qty: s.suggested_qty } })}>
                          {tr('Put on my list…')}
                        </button>
                      </MoreMenu>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      {near.length > 0 && (
        <section className="card">
          <header className="card-head">
            <h2>{tr('At the minimum')}</h2>
          </header>
          <ul className="inv-list inv-list-plain">
            {near.map((l) => (
              <li key={l.id}>
                <div className="inv-item">
                  <span className="inv-name">{l.name}</span>
                  <span className="inv-meta">{tr('{have} at home, minimum {min}: one more used puts it on the list', { have: (l.available_total ?? 0).toLocaleString(locale), min: (l.min_stock ?? 0).toLocaleString(locale) })}</span>
                  <span className="inv-acts">
                    <button className="btn btn-small" onClick={() => open({ txn: l, kind: 'PURCHASE' })}>
                      {tr('Bought…')}
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(bought.length > 0 || doneItems.length > 0) && (
        <section className="card">
          <header className="card-head">
            <h2>{tr('Bought in the last 30 days')}</h2>
          </header>
          <ul className="inv-list inv-list-plain">
            {doneItems.map((i) => (
              <li key={`i${i.id}`}>
                <div className="inv-item">
                  <span className="inv-name">
                    {i.description} <span className="muted">· {i.qty.toLocaleString(locale)}×</span>
                  </span>
                  <span className="inv-meta">
                    {i.purchased_on ? when(i.purchased_on) : ''} · {tr('from your list')}
                  </span>
                </div>
              </li>
            ))}
            {bought.map((w) => (
              <li key={w.id}>
                <div className="inv-item">
                  <span className="inv-name">{w.transactions.map((t) => t.text).join(' · ')}</span>
                  <span className="inv-meta">
                    {when(w.performed_at)}
                    {w.cost_cents ? ` · ${euro(w.cost_cents)}` : ''}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

function Records({ view, parts, seg, setSeg, onChange }: { view: InventoryView; parts: ComponentSummary[] | null; seg: string; setSeg: (s: string) => void; onChange: (m: string) => void }) {
  const SEGS: [string, string][] = [
    ['products', tr('Products')],
    ['history', tr('Part history')],
    ['life', tr('Part life')],
    ['changes', tr('Changes (undo)')],
  ]
  return (
    <>
      <div className="seg" role="tablist" aria-label={tr('Products and records')}>
        {SEGS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={seg === k} className={seg === k ? 'seg-on' : ''} onClick={() => setSeg(k)}>
            {l}
          </button>
        ))}
      </div>
      {seg === 'products' && <ProductList parts={parts} />}
      {seg === 'history' && (
        <>
          <section className="card">
            <header className="card-head">
              <h2>{tr('What happened to parts')}</h2>
            </header>
            {view.history.length === 0 ? (
              <Empty title={tr('No removed parts yet')} />
            ) : (
              <ul className="list">
                {view.history.map((h, i) => (
                  <li key={i} className={h.voided ? 'excluded' : ''}>
                    <span>{when(h.on)}</span>
                    <Link to={`/inventory/${h.component_id}`}>{h.label}</Link>
                    <span className="small">
                      {h.text}
                      {h.note ? ` · ${h.note}` : ''}
                      {h.voided ? tr(' · undone') : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card">
            <header className="card-head">
              <h2>{tr('Out of use (kept for history)')}</h2>
            </header>
            {view.out_of_use.length === 0 ? (
              <Empty title={tr('No retired parts')}>{tr('Retired, sold or discarded parts stay here with their full history.')}</Empty>
            ) : (
              <ul className="list">
                {view.out_of_use.map((r) => (
                  <li key={r.id} className="excluded">
                    <Link to={`/inventory/${r.id}`}>{r.label}</Link>
                    <span className="small">
                      {r.type_name} · {datesIn(r.location.text)} · {usageText(r.usage)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      {seg === 'life' && (
        <section className="card">
          <PartLife />
        </section>
      )}
      {seg === 'changes' && (
        <section className="card">
          <header className="card-head">
            <h2>{tr('Changes (can be undone)')}</h2>
          </header>
          <Sessions rows={view.sessions} onChange={onChange} />
        </section>
      )}
    </>
  )
}

export default function InventoryPage() {
  const { toast } = useApp()
  const phone = useIsPhone()
  const [params, setParams] = useSearchParams()
  const raw = params.get('tab')
  // an old bookmark (?tab=chains …) opens the section and filter that hold it now
  useEffect(() => {
    const old = raw ? OLD_INVENTORY_TABS[raw] : undefined
    if (old) setParams({ ...(old[0] === 'parts' ? {} : { tab: old[0] }), ...old[1] }, { replace: true })
  }, [raw, setParams])
  const tab = inventoryTab(raw)
  const view = useApi<InventoryView>('/inventory')
  const parts = useApi<ComponentSummary[]>(tab === 'parts' || tab === 'records' ? '/components' : null)
  const [sheet, setSheet] = useState<null | { part: string | undefined; preset?: PartPreset } | 'stock' | 'supply' | 'json'>(null)
  const [stockSheet, setStockSheet] = useState<StockSheet | null>(null)
  const [shopSheet, setShopSheet] = useState<ShopSheet | null>(null)
  const changed = (msg: string) => {
    setSheet(null)
    setStockSheet(null)
    setShopSheet(null)
    toast(msg)
    view.reload()
    parts.reload()
  }
  // phones: Add sits in the header next to Settings (no floating button over the list, DECISIONS 165)
  const [headSlot, setHeadSlot] = useState<HTMLElement | null>(null)
  useEffect(() => setHeadSlot(document.getElementById('topbar-actions')), [])
  const v = view.data
  const toBuy = v ? v.shopping_list.length + v.shopping_items.filter((i) => i.status !== 'PURCHASED').length : 0
  const go = (t: string) => setParams(t === 'parts' ? {} : { tab: t })
  const physical = v ? [...v.available, ...v.needs_service.filter((r) => !v.available.some((a) => a.id === r.id))] : []
  const ready = physical.filter((r) => r.readiness === 'READY').length
  const work = physical.length - ready
  const addMenu = (
    <MoreMenu label={tr('Add')} text={tr('Add')} primary className="add-menu">
      {tab === 'shopping' && (
        <>
      <span className="menu-head">{tr('Shopping list')}</span>
      <button type="button" role="menuitem" onClick={() => setShopSheet({ add: null })}>
        {tr('Item to buy…')}
        <small>{tr('anything, with or without a product')}</small>
      </button>
          <span className="menu-sep" />
        </>
      )}
      <span className="menu-head">{tr('A physical part (own km and history)')}</span>
      <button type="button" role="menuitem" onClick={() => setSheet({ part: undefined })}>
        {tr('Part…')}
        <small>{tr('spare or for a bike · one or several of the same')}</small>
      </button>
      <span className="menu-head">{tr('Counted, no km per piece')}</span>
      <button type="button" role="menuitem" onClick={() => setSheet('stock')}>
        {tr('Counted stock…')}
        <small>{tr('tubes, quick links, pad sets')}</small>
      </button>
      <button type="button" role="menuitem" onClick={() => setSheet('supply')}>
        {tr('Consumable…')}
        <small>{tr('wax, sealant, brake fluid, grease')}</small>
      </button>
      {tab !== 'shopping' && (
        <>
          <span className="menu-sep" />
          <button type="button" role="menuitem" onClick={() => setShopSheet({ add: null })}>
            {tr('Item to buy…')}
            <small>{tr('anything, with or without a product')}</small>
          </button>
        </>
      )}
      <span className="menu-sep" />
      <button type="button" role="menuitem" onClick={() => setSheet('json')}>
        {tr('Import products (JSON)…')}
      </button>
    </MoreMenu>
  )
  return (
    <div className="inventory">
      <div className="page-head">
        <h1 className="page-title">{tr('Inventory')}</h1>
        <div className="page-actions">
          {!phone && addMenu}
        </div>
      </div>
      <div className="tabs inv-tabs" role="tablist">
        {INVENTORY_TABS.map(([k, l, short]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'tab-on' : ''}`} onClick={() => go(k)}>
            {phone ? short : l}
            {k === 'shopping' && toBuy > 0 && <span className="count count-bad">{toBuy}</span>}
          </button>
        ))}
      </div>
      {phone && headSlot && createPortal(addMenu, headSlot)}
      {view.loading && !v && <Loading />}
      {view.error && <ErrorBox error={view.error} onRetry={view.reload} />}
      {v && tab === 'parts' && (
        <>
          <div className="inv-glance" aria-label={tr('At a glance')}>
            <button type="button" onClick={() => setParams({ show: 'ready' })}>
              <b>{ready}</b> {tr('ready to install')}
            </button>
            <button type="button" onClick={() => setParams({ show: 'work' })}>
              <b>{work}</b> {tr('need attention')}
            </button>
            {v.stock.length > 0 && (
              <span className="hide-phone">
                <b>{v.stock.length}</b> {trn('counted line', 'counted lines', v.stock.length)}
              </span>
            )}
            {toBuy > 0 && (
              <button type="button" onClick={() => go('shopping')}>
                <b className="low">{toBuy}</b> {tr('to buy')}
              </button>
            )}
          </div>
          <SpareParts view={v} parts={parts.data} params={params} set={(p) => setParams(p)} phone={phone} open={setStockSheet} />
        </>
      )}
      {v && tab === 'consumables' && (
        <>
          <Consumables lines={v.supplies} phone={phone} open={setStockSheet} />
        </>
      )}
      {v && tab === 'shopping' && <ShoppingList view={v} open={setStockSheet} addPart={(t, preset) => setSheet({ part: t, preset })} sheet={setShopSheet} onChange={changed} />}
      {shopSheet && (
        <Sheet title={'edit' in shopSheet ? tr('Edit {name}', { name: shopSheet.edit.description }) : tr('Add to your shopping list')} onClose={() => setShopSheet(null)}>
          <ShoppingItemForm item={'edit' in shopSheet ? shopSheet.edit : undefined} preset={'add' in shopSheet ? shopSheet.add ?? undefined : undefined} onDone={changed} />
        </Sheet>
      )}
      {v && tab === 'records' && <Records view={v} parts={parts.data} seg={params.get('seg') ?? 'products'} setSeg={(s) => setParams(s === 'products' ? { tab: 'records' } : { tab: 'records', seg: s })} onChange={changed} />}
      <StockSheets sheet={stockSheet} close={() => setStockSheet(null)} done={changed} />
      {sheet && typeof sheet === 'object' && (
        <Sheet title={tr('Add part')} onClose={() => setSheet(null)}>
          <ComponentForm
            presetType={sheet.part}
            preset={sheet.preset}
            onSaved={(c, typed) => {
              const n = c.created?.length ?? 1
              if (n > 1) changed(tr('{n} × {label} added as separate spares.', { n, label: typed || c.label }))
              else changed(tr('{label} added.', { label: c.label }))
            }}
            onGroupset={changed}
            onCancel={() => setSheet(null)}
          />
        </Sheet>
      )}
      {sheet === 'json' && (
        <Sheet title={tr('Import products from JSON')} onClose={() => setSheet(null)}>
          <ProductImport onDone={changed} />
        </Sheet>
      )}
      {sheet === 'stock' && (
        <Sheet title={tr('Add counted stock')} onClose={() => setSheet(null)}>
          <AddStockForm mode="COUNTED" onDone={changed} />
        </Sheet>
      )}
      {sheet === 'supply' && (
        <Sheet title={tr('Add consumable')} onClose={() => setSheet(null)}>
          <AddStockForm mode="BULK" onDone={changed} />
        </Sheet>
      )}
    </div>
  )
}

