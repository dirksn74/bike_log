import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { Card, Empty, ErrorBox, Field, FormError, Icon, Loading, Sheet } from '../components/ui'
import { Help } from '../components/ui/Help'
import { MoreMenu } from '../components/ui/MoreMenu'
import { useApp } from '../context'
import { setHome, useCrumb } from '../crumbs'
import { euro, toCents, usageText, when } from '../format'
import { useApi, useIsPhone } from '../hooks'
import { locale, tr, trn } from '../i18n'
import type { Bike, ComponentSummary, SpecFieldDef } from '../types'
import { ComponentForm } from './Inventory'
import { productName } from './inventoryData'

/**
 * Products (UX phase 5, DECISIONS 162): what you can buy, kept apart from the physical parts you own.
 * A product carries the shared specs, compatibility and import source; every physical part of it keeps its
 * own km and history, and nothing is added up per product (no "product lifetime").
 */
export interface Product {
  id: number
  uuid: string
  component_type: string
  maker: string | null
  model: string
  specs: Record<string, unknown>
  spec_source: string | null
  spec_version: string | null
  notes: string | null
  list_price_cents: number | null
  compatibility: { bike_id: number; bike: string | null; verified: boolean; note: string | null }[]
  min_spares?: number | null
}

interface ProductSpares {
  minimum: number | null
  have: number
  counted: number
  ready: number
  needs_preparation: number
  not_counted: { installed: number; awaiting_repair: number; worn: number; retired: number }
  low: boolean
  need: number
}

function sparesText(sp: ProductSpares): string {
  const parts = [trn('{n} spare', '{n} spares', sp.have)]
  if (sp.counted) parts.push(tr('{n} of them counted stock', { n: sp.counted }))
  if (sp.needs_preparation) parts.push(tr('{n} still needs preparation', { n: sp.needs_preparation }))
  return parts.join(' · ')
}

function notCountedText(sp: ProductSpares): string | null {
  const n = sp.not_counted
  const out = [
    n.installed ? tr('{n} installed', { n: n.installed }) : '',
    n.awaiting_repair ? tr('{n} awaiting inspection or repair', { n: n.awaiting_repair }) : '',
    n.worn ? tr('{n} worn', { n: n.worn }) : '',
    n.retired ? tr('{n} retired', { n: n.retired }) : '',
  ].filter(Boolean)
  return out.length ? tr('Not counted: {list}', { list: out.join(', ') }) : null
}

function MinSparesForm({ p, min, onDone }: { p: Product; min: number | null; onDone: (m: string) => void }) {
  const [v, setV] = useState(min ? String(min) : '')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function save() {
    setErr(null)
    const n = v.trim() === '' ? 0 : Number(v)
    if (!Number.isInteger(n) || n < 0 || n > 99) return setErr(tr('Spares to keep: a whole number from 0 to 99'))
    setBusy(true)
    try {
      await api.patch(`/products/${p.id}`, { min_spares: n })
      onDone(n ? trn('Keeping {n} spare.', 'Keeping {n} spares.', n) : tr('No minimum for this product.'))
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <Field label={tr('Spares to keep of this product')} hint={tr('Empty or 0: no minimum. Counted: spares off the bike that you can use, also ones that still need preparation such as waxing. Not counted: installed, awaiting repair, worn or retired parts.')}>
        <input inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} placeholder="0" />
      </Field>
      <p className="small muted">{tr('A minimum for the part type (Settings → Workshop and inventory) still applies. The shopping list asks only once for what both need.')}</p>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy} onClick={save}>
          {busy ? tr('Saving…') : tr('Save minimum')}
        </button>
      </div>
    </div>
  )
}

const isOwned = (c: ComponentSummary) => c.status === 'ACTIVE'

function compatText(p: Product): string {
  if (!p.compatibility.length) return tr('not recorded')
  const v = p.compatibility.filter((c) => c.verified).length
  return v === p.compatibility.length ? trn('fits {n} bike (checked)', 'fits {n} bikes (checked)', v) : trn('{n} bike recorded', '{n} bikes recorded', p.compatibility.length)
}

/** Product definitions as a JSON file in the import format (bikelog.products.v1): no physical parts, no
 * prices paid, nothing private; it can be read back with Import products. */
function exportProducts(list: Product[], version: string) {
  const doc = {
    format: 'bikelog.products.v1',
    // marks the file as Bike Log's own: the import then keeps every spec value as written (DECISIONS 166)
    exported_by: { app: 'Bike Log', version },
    products: list.map((p) => ({
      component_type: p.component_type,
      maker: p.maker ?? undefined,
      model: p.model,
      ...(p.list_price_cents !== null ? { list_price: p.list_price_cents / 100, currency: 'EUR' } : {}),
      specs: p.specs ?? {},
      ...(p.spec_source ? { source: { url: p.spec_source } } : {}),
      ...(p.notes ? { notes: p.notes } : {}),
    })),
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `bikelog-products-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function ProductList({ parts }: { parts: ComponentSummary[] | null }) {
  const { meta } = useApp()
  const phone = useIsPhone()
  const nav = useNavigate()
  const products = useApi<Product[]>('/products')
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [limit, setLimit] = useState(50)
  if (products.loading && !products.data) return <Loading />
  if (products.error) return <ErrorBox error={products.error} onRetry={products.reload} />
  const list = products.data ?? []
  const typeName = (code: string) => meta.component_types.find((t) => t.code === code)?.name ?? code
  const owned = (id: number) => (parts ?? []).filter((c) => c.product_id === id && isOwned(c))
  const needle = q.trim().toLowerCase()
  const shown = list
    .filter((p) => (!type || p.component_type === type) && (!needle || `${productName(p)} ${typeName(p.component_type)}`.toLowerCase().includes(needle)))
    .sort((a, b) => owned(b.id).length - owned(a.id).length || productName(a).localeCompare(productName(b)))
  const types = Array.from(new Set(list.map((p) => p.component_type))).sort((a, b) => typeName(a).localeCompare(typeName(b)))
  if (!list.length) return <Empty title={tr('No products yet')}>{tr('A product is what you can buy (maker and model). It is created when you add a part with a model, or with Add → Import products.')}</Empty>
  return (
    <>
      <div className="inv-tools inv-tools-products">
        <label className="inv-search">
          <Icon name="search" size={18} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Search maker or model …')} aria-label={tr('Search maker or model …')} />
        </label>
        <label className="fselect">
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label={tr('Type')}>
            <option value="">{tr('All types')}</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {typeName(t)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn hide-phone" onClick={() => exportProducts(list, meta.full_version)}>
          {tr('Export JSON')}
        </button>
      </div>
      {shown.length === 0 ? (
        <Empty title={tr('Nothing matches')} />
      ) : phone ? (
        <ul className="inv-list">
          {shown.slice(0, limit).map((p) => (
            <li key={p.id}>
              <Link to={`/inventory/products/${p.id}`} className="inv-item">
                <span className="inv-name">{productName(p)}</span>
                <span className="inv-meta">
                  {typeName(p.component_type)} · {trn('{n} of your parts', '{n} of your parts', owned(p.id).length)}
                </span>
                <Icon name="chevronRight" size={18} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <table className="table inv-table">
          <thead>
            <tr>
              <th>{tr('Product')}</th>
              <th>{tr('Type')}</th>
              <th className="num">{tr('Your parts')}</th>
              <th>{tr('Compatibility')}</th>
              <th>{tr('Specs from')}</th>
            </tr>
          </thead>
          <tbody>
            {shown.slice(0, limit).map((p) => {
              const o = owned(p.id)
              const inst = o.filter((c) => c.location.state === 'INSTALLED').length
              return (
                <tr key={p.id} onClick={() => nav(`/inventory/products/${p.id}`)}>
                  <td>
                    <Link to={`/inventory/products/${p.id}`}>
                      <strong>{productName(p)}</strong>
                    </Link>
                  </td>
                  <td>{typeName(p.component_type)}</td>
                  <td className="num">
                    {o.length}
                    {o.length > 0 && <span className="sub">{tr('{a} installed · {b} not', { a: inst, b: o.length - inst })}</span>}
                  </td>
                  <td className="small">{compatText(p)}</td>
                  <td className="small muted">{p.spec_source ? tr('import / source recorded') : tr('entered here')}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {shown.length > limit && (
        <p className="center">
          <button className="btn" onClick={() => setLimit(limit + 50)}>
            {tr('Show {n} more', { n: Math.min(50, shown.length - limit) })}
          </button>
        </p>
      )}
      <p className="footnote">{trn('{n} product', '{n} products', list.length)}</p>
    </>
  )
}

function specValue(v: unknown): string {
  if (typeof v === 'boolean') return v ? tr('yes') : tr('no')
  if (typeof v === 'number') return v.toLocaleString(locale)
  return String(v)
}

function EditProduct({ p, onDone }: { p: Product; onDone: (m: string) => void }) {
  const [f, setF] = useState({ maker: p.maker ?? '', model: p.model, notes: p.notes ?? '', price: p.list_price_cents === null ? '' : (p.list_price_cents / 100).toLocaleString(locale, { minimumFractionDigits: 2 }) })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function save() {
    setErr(null)
    const price = toCents(f.price)
    if (Number.isNaN(price)) return setErr(tr('Price: enter an amount such as 49,90'))
    if (!f.model.trim()) return setErr(tr('The model needs a name'))
    setBusy(true)
    try {
      await api.patch(`/products/${p.id}`, { maker: f.maker.trim() || null, model: f.model.trim(), notes: f.notes.trim() || null, list_price_cents: price })
      onDone(tr('Product saved.'))
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <p className="small muted">{tr('Changes apply to the product only. Your parts keep their own names, km and history.')}</p>
      <div className="row">
        <Field label={tr('Maker')}>
          <input value={f.maker} onChange={(e) => setF({ ...f, maker: e.target.value })} />
        </Field>
        <Field label={tr('Model')}>
          <input value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} />
        </Field>
      </div>
      <Field label={tr('List price (optional)')}>
        <input inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder="€" />
      </Field>
      <Field label={tr('Notes (optional)')}>
        <textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      </Field>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy} onClick={save}>
          {busy ? tr('Saving…') : tr('Save product')}
        </button>
      </div>
    </div>
  )
}

function CompatForm({ p, onDone }: { p: Product; onDone: (m: string) => void }) {
  const bikes = useApi<Bike[]>('/bikes')
  const [f, setF] = useState({ bike: '', verified: true, note: '' })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function save() {
    setErr(null)
    setBusy(true)
    try {
      await api.post(`/products/${p.id}/compatibility`, { bike_id: Number(f.bike), verified: f.verified, note: f.note.trim() || null })
      onDone(tr('Compatibility saved.'))
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <p className="small muted">{tr('Record what you checked, e.g. against the bike maker’s spec sheet. Speed count or wheel size alone is not a check.')}</p>
      <Field label={tr('Bike')}>
        <select value={f.bike} onChange={(e) => setF({ ...f, bike: e.target.value })}>
          <option value="">{tr('Pick…')}</option>
          {bikes.data?.filter((b) => b.status === 'ACTIVE').map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </Field>
      <label className="check">
        <input type="checkbox" checked={f.verified} onChange={(e) => setF({ ...f, verified: e.target.checked })} /> {tr('Checked: it fits')}
      </label>
      <Field label={tr('Evidence or note (optional)')}>
        <input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={tr('maker spec sheet, fitted and tested …')} />
      </Field>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy || !f.bike} onClick={save}>
          {busy ? tr('Saving…') : tr('Save compatibility')}
        </button>
      </div>
    </div>
  )
}

export function ProductPage() {
  const { id } = useParams()
  const { meta, toast } = useApp()
  const phone = useIsPhone()
  const products = useApi<Product[]>('/products')
  const parts = useApi<ComponentSummary[]>('/components')
  const spares = useApi<ProductSpares>(`/products/${id}/spares`)
  const [sheet, setSheet] = useState<null | 'edit' | 'compat' | 'add' | 'min'>(null)
  const p = products.data?.find((x) => String(x.id) === id) ?? null
  const path = `/inventory/products/${id}`
  useCrumb(path, p ? productName(p) : null)
  const known = !!p
  useEffect(() => {
    if (known) setHome(path, ['/inventory?tab=records'], {})
  }, [known, path])
  if ((products.loading && !products.data) || (parts.loading && !parts.data)) return <Loading />
  if (products.error) return <ErrorBox error={products.error} onRetry={products.reload} />
  if (!p) return <Empty title={tr('Product not found')} />
  const type = meta.component_types.find((t) => t.code === p.component_type)
  const fields: SpecFieldDef[] = type?.specs ?? []
  const mine = (parts.data ?? []).filter((c) => c.product_id === p.id).sort((a, b) => Number(a.status !== 'ACTIVE') - Number(b.status !== 'ACTIVE') || a.label.localeCompare(b.label))
  const specs = Object.entries(p.specs ?? {}).filter(([, v]) => v !== null && v !== '')
  const done = (m: string) => {
    setSheet(null)
    toast(m)
    products.reload()
    parts.reload()
    spares.reload()
  }
  const sp = spares.data
  const priced = mine.filter((c) => c.price_cents !== null)
  return (
    <div className="product-page">
      <div className="page-head">
        <h1 className="page-title page-title-keep">{productName(p)}</h1>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setSheet('add')}>
            <Icon name="plus" /> {phone ? tr('Add part') : tr('Add a part of this product')}
          </button>
          <MoreMenu label={tr('More for {name}', { name: productName(p) })}>
            <button type="button" role="menuitem" onClick={() => setSheet('edit')}>
              {tr('Edit product')}
            </button>
            <button type="button" role="menuitem" onClick={() => setSheet('compat')}>
              {tr('Record compatibility…')}
            </button>
            <button type="button" role="menuitem" onClick={() => setSheet('min')}>
              {tr('Spares to keep…')}
            </button>
          </MoreMenu>
        </div>
      </div>
      <p className="muted small product-sub">
        {type?.name ?? p.component_type}
        {p.list_price_cents !== null && ` · ${tr('list price {price}', { price: euro(p.list_price_cents) })}`}
      </p>
      <div className="grid product-grid">
        <Card title={<>{tr('Your parts of this product')} <span className="muted small">{mine.length}</span> <Help>{tr('Each physical part keeps its own km and history. Nothing is added up per product.')}</Help></>} className="span-2">
          {mine.length === 0 ? (
            <Empty title={tr('You have no part of this product')} />
          ) : (
            <ul className="inv-list inv-list-plain">
              {mine.map((c) => (
                <li key={c.id} className={c.status !== 'ACTIVE' ? 'excluded' : ''}>
                  <Link to={`/inventory/${c.id}`} className="inv-item">
                    <span className="inv-name">{c.label}</span>
                    <span className="inv-meta">
                      {c.location.text} · {usageText(c.usage)}
                      {c.purchase_date ? ` · ${tr('bought {date}', { date: when(c.purchase_date) })}` : ''}
                      {c.price_cents !== null ? ` · ${euro(c.price_cents)}` : ''}
                    </span>
                    <Icon name="chevronRight" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={tr('Spares to keep')} className="product-min" actions={<button className="btn btn-small" onClick={() => setSheet('min')}>{sp?.minimum ? tr('Change…') : tr('Set…')}</button>}>
          {sp ? (
            <>
              <p className={sp.low ? 'st st-warn' : 'small'}>
                {sp.minimum ? tr('Keep {n}', { n: sp.minimum }) + ' · ' : ''}
                {sparesText(sp)}
                {sp.low && ` · ${trn('buy {n} more', 'buy {n} more', sp.need)}`}
              </p>
              {!sp.minimum && <p className="small muted">{tr('No minimum for this product. Set one to see it on the shopping list when you run low.')}</p>}
              {notCountedText(sp) && <p className="small muted">{notCountedText(sp)}</p>}
            </>
          ) : (
            <p className="small muted">{tr('Loading…')}</p>
          )}
        </Card>
        <Card title={tr('Product specs')}>
          {specs.length === 0 ? (
            <p className="small muted">{tr('No specs recorded. Add them with Import products, or on a part under Properties.')}</p>
          ) : (
            <dl className="kv-list">
              {specs.map(([k, v]) => {
                const fd = fields.find((x) => x.key === k)
                return (
                  <div key={k}>
                    <dt>{fd?.label ?? k}</dt>
                    <dd>
                      {specValue(v)}
                      {fd?.unit ? ` ${fd.unit}` : ''}
                    </dd>
                  </div>
                )
              })}
            </dl>
          )}
          <p className="small muted">
            {p.spec_source ? tr('Source: {src}', { src: p.spec_source }) : tr('Source: entered in the app')}
            {p.spec_version ? ` · ${p.spec_version}` : ''}
          </p>
          {p.notes && <p className="small">{p.notes}</p>}
        </Card>
        <Card title={tr('Compatibility')} actions={<button className="btn btn-small" onClick={() => setSheet('compat')}>{tr('Record…')}</button>}>
          {p.compatibility.length === 0 ? (
            <p className="small muted">{tr('Not recorded for any bike. Installing a part is not a compatibility check.')}</p>
          ) : (
            <ul className="list">
              {p.compatibility.map((c) => (
                <li key={c.bike_id}>
                  <span>
                    <strong>{c.bike}</strong> · {c.verified ? tr('checked: fits') : tr('not checked')}
                    {c.note && <span className="small muted"> · {c.note}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={tr('Costs')}>
          {priced.length === 0 ? (
            <p className="small muted">{trn('No price recorded for your {n} part.', 'No prices recorded for your {n} parts.', mine.length)}</p>
          ) : (
            <p className="small">
              {trn('{n} part with a price', '{n} parts with a price', priced.length)}: {priced.map((c) => euro(c.price_cents)).join(' · ')}
            </p>
          )}
        </Card>
      </div>
      {sheet === 'edit' && (
        <Sheet title={tr('Edit product')} onClose={() => setSheet(null)}>
          <EditProduct p={p} onDone={done} />
        </Sheet>
      )}
      {sheet === 'compat' && (
        <Sheet title={tr('Record compatibility · {name}', { name: productName(p) })} onClose={() => setSheet(null)}>
          <CompatForm p={p} onDone={done} />
        </Sheet>
      )}
      {sheet === 'min' && (
        <Sheet title={tr('Spares to keep · {name}', { name: productName(p) })} onClose={() => setSheet(null)}>
          <MinSparesForm p={p} min={sp?.minimum ?? p.min_spares ?? null} onDone={done} />
        </Sheet>
      )}
      {sheet === 'add' && (
        <Sheet title={tr('Add part')} onClose={() => setSheet(null)}>
          <ComponentForm presetType={p.component_type} preset={{ maker: p.maker, model: p.model }} onSaved={(c) => done(tr('{label} added.', { label: c.label }))} onCancel={() => setSheet(null)} />
        </Sheet>
      )}
    </div>
  )
}
