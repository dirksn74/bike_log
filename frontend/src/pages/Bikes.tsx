import { type ReactNode, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, newOpId } from '../api'
import Bundles from '../components/Bundles'
import { BikePhoto } from '../components/BikePhoto'
import { useBikePhoto } from '../components/useBikePhoto'
import { BikeIncidents } from '../components/Incidents'
import GroupsetImport from '../components/GroupsetImport'
import ChangeLog from '../components/ChangeLog'
import Journal from '../components/Journal'
import LogMaintenance from '../components/LogMaintenance'
import { RemoveForm, ReplaceForm } from '../components/PartChange'
import { RotateTires, SwapTube } from '../components/Repairs'
import MountPicker, { type MountTarget } from '../components/MountPicker'
import ChainRotation from '../components/ChainRotation'
import InstalledParts from '../components/InstalledParts'
import { NEEDS_WORK, PART_GROUPS, groupCounts, groupPills, partStatus, placeRows } from '../components/bikeParts'
import { IncidentRows } from '../components/Incidents'
import { prioritise, urgency } from '../components/taskText'
import { MoreMenu } from '../components/ui/MoreMenu'
import EventLog from '../components/EventLog'
import Timeline from '../components/Timeline'
import { AwayCard } from '../components/ServiceOrders'
import ShopPicker from '../components/ShopPicker'
import InstallHere from '../components/InstallHere'
import TaskList, { GroupedTasks } from '../components/TaskList'
import { Card, ChangeNotice, Empty, ErrorBox, Field, FormError, Icon, Loading, Sheet, StatusBadge, Tag } from '../components/ui'
import { confirmAction } from '../components/ui/confirm'
import { useApp } from '../context'
import { centsInput, certaintyLabel, dayShort, duration, euro, km, slotName, toCents, today, usageText, when } from '../format'
import { BIKE_TABS, bikeTab, useCrumb } from '../crumbs'
import { useApi } from '../hooks'
import { RideDetailView } from './Rides'
import { ComponentForm } from './Inventory'
import type { Bike, BikeCosts, BrakeRow, ChainRotationData, Change, ComponentSummary, EventRow, GroupsetSummary, OpResult, RideIncident, RideRow, ServiceOrder, SetupRow, Task } from '../types'
import { tr, codeText, trn, lc, locale } from '../i18n'

export function BikeForm({ onSaved }: { onSaved: (b: Bike) => void }) {
  const { meta } = useApp()
  const [f, setF] = useState({ name: '', maker: '', model: '', strava_gear_id: '', starting_km: '', starting_date: today(), starting_is_estimate: false, price: '', purchase_date: '', shifting: '', shop: '' })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [opId] = useState(newOpId)
  async function save() {
    setBusy(true)
    setError(null)
    try {
      const body: Record<string, unknown> = { name: f.name }
      if (f.maker) body.maker = f.maker
      if (f.model) body.model = f.model
      if (f.strava_gear_id) body.strava_gear_id = f.strava_gear_id
      const price = toCents(f.price)
      if (Number.isNaN(price)) throw new Error(tr('Price: enter an amount such as 3.499,00 or 3499'))
      if (price !== null) body.purchase_price_cents = price
      if (f.purchase_date) body.purchase_date = f.purchase_date
      if (f.shop.trim()) body.shop = f.shop.trim()
      if (f.shifting) body.shifting = f.shifting
      if (f.starting_km) Object.assign(body, { starting_km: Number(f.starting_km), starting_date: f.starting_date, starting_is_estimate: f.starting_is_estimate })
      onSaved(await api.post<Bike>('/bikes', body, opId))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <Field label={tr('Name')}>
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={tr('TIME NXR')} autoFocus />
      </Field>
      <div className="row">
        <Field label={tr('Maker (optional)')}>
          <input value={f.maker} onChange={(e) => setF({ ...f, maker: e.target.value })} />
        </Field>
        <Field label={tr('Model (optional)')}>
          <input value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} />
        </Field>
      </div>
      <div className="row">
        <Field label={tr('Purchase price (optional)')} hint={tr('Initial cost of the bike.')}>
          <input inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder="€" />
        </Field>
        <Field label={tr('Bought on (optional)')}>
          <input type="date" value={f.purchase_date} onChange={(e) => setF({ ...f, purchase_date: e.target.value })} />
        </Field>
      </div>
      <div className="row">
        <ShopPicker value={f.shop} onChange={(v) => setF({ ...f, shop: v })} />
      </div>
      <Field label={tr('Shifting')} hint={tr('Decides which reminders apply (Di2 checks or cable checks). Not set: electronic once a Di2/AXS battery is fitted.')}>
        <select aria-label={tr('Shifting')} value={f.shifting} onChange={(e) => setF({ ...f, shifting: e.target.value })}>
          <option value="">{tr('Not set')}</option>
          {meta.shifting_types.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label={tr('Odometer when you start tracking (optional)')} hint={tr('Leave empty if unknown. Rides before this date are inside this value.')}>
        <div className="row">
          <input inputMode="decimal" value={f.starting_km} onChange={(e) => setF({ ...f, starting_km: e.target.value })} placeholder="km" />
          <input type="date" value={f.starting_date} onChange={(e) => setF({ ...f, starting_date: e.target.value })} />
        </div>
      </Field>
      <label className="check">
        <input type="checkbox" checked={f.starting_is_estimate} onChange={(e) => setF({ ...f, starting_is_estimate: e.target.checked })} /> {tr('The odometer value is an estimate')}
      </label>
      <Field label={tr('Strava gear id (optional)')} hint={tr('Only used to match imported rides to this bike.')}>
        <input value={f.strava_gear_id} onChange={(e) => setF({ ...f, strava_gear_id: e.target.value })} placeholder="90000001" />
      </Field>
      <FormError error={error} />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy || !f.name.trim()} onClick={save}>
          {busy ? tr('Saving…') : tr('Add bike')}
        </button>
      </div>
    </div>
  )
}

export function BikesPage() {
  const { data, error, loading, reload } = useApi<Bike[]>('/bikes')
  const [adding, setAdding] = useState(false)
  const nav = useNavigate()
  return (
    <Card title={tr('Bikes')} actions={<button className="btn btn-primary" onClick={() => setAdding(true)}>{tr('Add bike')}</button>}>
      {loading && !data && <Loading />}
      {error && <ErrorBox error={error} onRetry={reload} />}
      {data && data.length === 0 && <Empty title={tr('No bikes yet')}>{tr('Add a bike to start logging rides and parts.')}</Empty>}
      {data && data.length > 0 && (
        <div className="cards">
          {data.filter((b) => b.status !== 'RETIRED').map((b) => (
            <Link key={b.id} to={`/bikes/${b.id}`} className="tile tile-bike">
              <BikePhoto bike={b} className="tile-photo" />
              <strong>{b.name}</strong>
              <span title={certaintyLabel(b.usage)}>{usageText(b.usage)}</span>
              <span className="muted small">
                {trn('{n} ride', '{n} rides', b.usage.ride_count)} · {certaintyLabel(b.usage)}
              </span>
              <span className="small">
                {tr('Initial {cost}', { cost: b.costs.initial_known ? euro(b.costs.initial_cents) : tr('not entered') })} {tr('· running')} {b.costs.estimated ? '≈' : ''}
                {euro(b.costs.running_cents)}
              </span>
              {b.open_tasks > 0 && <Tag tone="warn">{b.open_tasks} {tr('due')}</Tag>}
            </Link>
          ))}
        </div>
      )}
      {data && data.some((b) => b.status === 'RETIRED') && (
        <details className="task-group" data-group="retired-bikes">
          <summary>
            <strong>{tr('Retired bikes')}</strong>
            <span className="muted small">{data.filter((b) => b.status === 'RETIRED').length}</span>
          </summary>
          <ul className="list">
            {data
              .filter((b) => b.status === 'RETIRED')
              .map((b) => (
                <li key={b.id}>
                  <Link to={`/bikes/${b.id}`}>{b.name}</Link>
                  <span className="muted small">
                    {usageText(b.usage)} · {trn('{n} ride', '{n} rides', b.usage.ride_count)}
                  </span>
                </li>
              ))}
          </ul>
        </details>
      )}
      {adding && (
        <Sheet title={tr('Add bike')} onClose={() => setAdding(false)}>
          <BikeForm onSaved={(b) => nav(`/bikes/${b.id}`)} />
        </Sheet>
      )}
    </Card>
  )
}

interface BikeDetail extends Bike {
  cost_detail: BikeCosts
  setup: SetupRow[]
  history_counts: { rides: number; installations: number; maintenance: number; journal: number; usage: number }
  history: { id: number; component_id: number; label: string; slot: string; on_label?: string | null; installed_at: string; removed_at: string | null; removal_reason: string | null; voided: boolean }[]
  queue: Task[]
  brakes: BrakeRow[]
  rides: RideRow[]
  events: EventRow[]
  groupset: GroupsetSummary | null
  away: ServiceOrder[]
}

// Install a part: one from storage, or a new part created and installed in one step (Dirk 2026-11-01:
// "i dont want to add something to the inventory first").
export function InstallForm({ bikeId, onDone }: { bikeId: number; onDone: (c: Change) => void }) {
  const stored = useApi<ComponentSummary[]>('/components?state=STORED')
  const [source, setSource] = useState<'stored' | 'new' | null>(null)
  if (stored.loading) return <Loading />
  const n = stored.data?.length ?? 0
  const src = source ?? (n ? 'stored' : 'new')
  return (
    <div className="form">
      <div className="chips" role="group" aria-label={tr('Which part?')}>
        <button className={`chip ${src === 'new' ? 'chip-on' : ''}`} onClick={() => setSource('new')}>
          {tr('A new part')}
        </button>
        <button className={`chip ${src === 'stored' ? 'chip-on' : ''}`} onClick={() => setSource('stored')} disabled={!n}>
          {tr('A part from storage (')}{n})
        </button>
      </div>
      {src === 'new' ? (
        <ComponentForm bikeId={bikeId} onSaved={(c) => onDone({ preview: false, deltas: [], notice: tr('{label} added and installed.', { label: c.label }) })} />
      ) : (
        <InstallStored bikeId={bikeId} stored={stored.data ?? []} onDone={onDone} />
      )}
    </div>
  )
}

function InstallStored({ bikeId, stored, onDone }: { bikeId: number; stored: ComponentSummary[]; onDone: (c: Change) => void }) {
  const { meta } = useApp()
  const [f, setF] = useState({ component_id: '', slot: '', at: today(), until: '' })
  const [mount, setMount] = useState<MountTarget | null>(null)
  const [preview, setPreview] = useState<Change | null>(null)
  const [error, setError] = useState<string | null>(null)
  const comp = stored.find((c) => String(c.id) === f.component_id)
  const ctype = meta.component_types.find((t) => t.code === comp?.component_type)
  const body = () => {
    const b: Record<string, unknown> = { at: f.at }
    if (mount?.parent_component_id) b.parent_component_id = mount.parent_component_id
    else b.bike_id = bikeId
    const slot = mount?.slot ?? f.slot
    if (slot) b.slot = slot
    if (f.until) b.until = f.until
    return b
  }
  async function run(dry: boolean) {
    setError(null)
    try {
      const r = await api.post<OpResult<unknown>>(`/components/${f.component_id}/install${dry ? '?dry_run=true' : ''}`, body())
      if (dry) setPreview(r.change)
      else onDone(r.change)
    } catch (e) {
      setError((e as Error).message)
      setPreview(null)
    }
  }
  return (
    <div className="form">
      <Field label={tr('Part from storage')}>
        <select
          value={f.component_id}
          onChange={(e) => {
            setF({ ...f, component_id: e.target.value, slot: '' })
            setMount(null)
          }}
        >
          <option value="">{tr('Pick a part…')}</option>
          {stored.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label} ({c.type_name}, {usageText(c.usage)})
            </option>
          ))}
        </select>
      </Field>
      {ctype && <MountPicker key={ctype.code} componentType={ctype.code} bikeId={bikeId} value={mount} onChange={setMount} />}
      {mount && mount.slot === null && (
        <Field label={tr('Position name')}>
          <input value={f.slot} onChange={(e) => setF({ ...f, slot: e.target.value.toUpperCase().replace(/\s+/g, '_') })} placeholder={tr('e.g. BOTTLE_CAGE_1')} />
        </Field>
      )}
      <div className="row">
        <Field label={tr('Installed on')} hint={tr('Effective date; history before today is fine.')}>
          <input type="date" value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} />
        </Field>
        <Field label={tr('Removed on (only for past periods)')}>
          <input type="date" value={f.until} onChange={(e) => setF({ ...f, until: e.target.value })} />
        </Field>
      </div>
      <ChangeNotice change={preview} />
      <FormError error={error} />
      <div className="form-actions">
        <button className="btn" disabled={!f.component_id || !mount} onClick={() => run(true)}>
          {tr('Preview mileage impact')}
        </button>
        <button className="btn btn-primary" disabled={!f.component_id || !mount} onClick={() => run(false)}>
          {tr('Install')}
        </button>
      </div>
    </div>
  )
}

export function BikeDetailPage() {
  const { id } = useParams()
  const { toast, meta } = useApp()
  const [params, setParams] = useSearchParams()
  const tab = bikeTab(params.get('tab'))
  const { data, error, loading, reload } = useApi<BikeDetail>(`/bikes/${id}`)
  useCrumb(`/bikes/${id}`, data?.name)
  const incidents = useApi<RideIncident[]>(`/bikes/${id}/incidents`)
  const openIncidents = incidents.data?.filter((r) => r.open && !r.removed) ?? []
  const photo = useBikePhoto(data, reload)
  const [sheet, setSheet] = useState<null | { kind: 'install' } | { kind: 'groupset'; replace?: boolean } | { kind: 'wheelset' } | { kind: 'costs' } | { kind: 'frameCost' } | { kind: 'swap'; title: string; rows: SetupRow[]; remove?: boolean; tube?: boolean } | { kind: 'rotate' } | { kind: 'log'; componentId?: number; actionCode?: string } | { kind: 'retire' } | { kind: 'edit' } | { kind: 'installType'; type: string; prefer?: number }>(params.get('add') === 'groupset' ? { kind: 'groupset', replace: true } : null)
  const nav = useNavigate()
  if (loading && !data) return <Loading />
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />
  if (!data) return null
  const done = (c: Change) => {
    setSheet(null)
    toast(c.notice)
    reload()
  }
  const finished = (msg: string) => {
    setSheet(null)
    toast(msg)
    reload()
    incidents.reload()
  }
  const go = (k: string, extra: Record<string, string> = {}) => {
    setParams(k === 'overview' ? extra : { tab: k, ...extra })
    window.scrollTo(0, 0)
  }
  const retired = data.status === 'RETIRED'
  const bare = new Set(bareOf(data.setup).map((w) => w.component_id))
  const noTube = new Set(tubelessOf(data.setup).map((w) => w.component_id))
  const changeMenu = (
    <ChangePartsMenu
      setup={data.setup}
      hasGroupset={!!data.groupset}
      onSwap={(title, rows, tube) => setSheet({ kind: 'swap', title, rows, tube })}
      onRotate={() => setSheet({ kind: 'rotate' })}
      onInstall={() => setSheet({ kind: 'install' })}
      onRemove={(rows) => setSheet({ kind: 'swap', title: tr('Remove a part'), rows, remove: true })}
      onReplaceGroupset={() => setSheet({ kind: 'groupset', replace: true })}
      onAddGroupset={() => setSheet({ kind: 'groupset' })}
      onWheelset={() => setSheet({ kind: 'wheelset' })}
      onInstallTire={() => setSheet({ kind: 'installType', type: 'TIRE' })}
      onInstallTube={() => setSheet({ kind: 'installType', type: 'INNER_TUBE' })}
    />
  )
  return (
    <div className="grid bike-page">
      <BikeHeader
        bike={data}
        compact={tab !== 'overview'}
        openIncidents={openIncidents.length}
        onRecord={() => setSheet({ kind: 'log' })}
        onRestore={async () => {
          await api.post(`/bikes/${data.id}/restore`, {})
          toast(tr('{name} is active again.', { name: data.name }))
          reload()
        }}
        menu={
          <MoreMenu label={tr('More for {name}', { name: data.name })}>
            <button type="button" role="menuitem" onClick={() => setSheet({ kind: 'edit' })}>
              {tr('Edit bike')}
            </button>
            <button type="button" role="menuitem" onClick={photo.pick}>
              {data.photo_url ? tr('Change photo') : tr('Add photo')}
            </button>
            <button type="button" role="menuitem" onClick={() => nav(`/todo?bike=${data.id}`)}>
              {tr('Print to-do list')}
            </button>
            {!retired && (
              <button type="button" role="menuitem" className="menu-danger" onClick={() => setSheet({ kind: 'retire' })}>
                {tr('Retire or delete…')}
              </button>
            )}
          </MoreMenu>
        }
      />
      {photo.input}
      <div className="tabs span-2 bike-tabs" role="tablist" aria-label={tr('Bike sections')}>
        {BIKE_TABS.map(([k, l, short]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'tab-on' : ''}`} onClick={() => go(k)}>
            <span className="hide-phone">{l}</span>
            <span className="phone-only">{short}</span>
            {k === 'rides' && openIncidents.length > 0 && <span className="count count-bad">{openIncidents.length}</span>}
          </button>
        ))}
      </div>
      {tab === 'overview' && (
        <>
          <AwayCard orders={data.away} onChanged={reload} />
          {!data.groupset && !retired && (
            // a new bike: say how to tell the app what is on it (first thing to do)
            <Card title={tr('Set up the parts')} className="span-2 setup-start">
              <p className="small muted">{tr('Tell the app what is on the bike: Add groupset puts a whole group on in one go; Change parts → Install a part adds single parts.')}</p>
              <div className="chips">
                <button className="btn btn-primary" onClick={() => setSheet({ kind: 'groupset' })}>
                  {tr('Add groupset')}
                </button>
                <button className="btn" onClick={() => setSheet({ kind: 'install' })}>
                  {tr('Install a part')}
                </button>
              </div>
            </Card>
          )}
          {/* wide screens: maintenance and incidents left, chain and part groups right (Dirk 2026-12-07) */}
          <div className="span-2 ov-cols">
            <div className="ov-main">
          <BikeAttention bike={data} reload={reload} />
          {openIncidents.length > 0 && (
            <Card
              title={<>{tr('Open incidents')} <span className="count count-bad">{openIncidents.length}</span></>}
              className="span-2 open-incidents"
              actions={<button className="linklike small" onClick={() => go('rides')}>{tr('All incidents')}</button>}
            >
              <IncidentRows incidents={openIncidents} bikeName={data.name} showRide onChanged={() => (incidents.reload(), reload())} compact />
            </Card>
          )}
            </div>
            <div className="ov-side">
          <ChainSummary bikeId={data.id} refresh={data} onRecord={(componentId, actionCode) => setSheet({ kind: 'log', componentId, actionCode })} onRotation={() => go('components', { part: 'chains' })} />
          <GroupTiles bike={data} onOpen={() => go('components')} onAttention={() => go('components', { show: 'attention' })} />
          <RecentWork events={data.events} onAll={() => go('history')} />
            </div>
          </div>
        </>
      )}
      {tab === 'components' && (
        <>
          <InstalledParts
            bikeId={data.id}
            bikeName={data.name}
            setup={data.setup}
            queue={data.queue}
            groupset={data.groupset}
            menu={retired ? null : changeMenu}
            bare={bare}
            noTube={noTube}
            onInstallTire={(row) => setSheet({ kind: 'installType', type: 'TIRE', prefer: row.component_id })}
            onInstallTube={(row) => setSheet({ kind: 'installType', type: 'INNER_TUBE', prefer: row.component_id })}
          />
          <ChainRotation bikeId={data.id} refresh={data} onChanged={reload} focus={params.get('part') === 'chains'} />
        </>
      )}
      {tab === 'rides' && (
        <>
          <Card title={<>{tr('Incidents')} {openIncidents.length > 0 && <span className="count count-bad">{openIncidents.length}</span>}</>} className="span-2">
            <BikeIncidents incidents={incidents.data} error={incidents.error} loading={incidents.loading} reload={() => (incidents.reload(), reload())} bikeName={data.name} />
          </Card>
          <BikeRides bikeId={data.id} onChanged={reload} />
        </>
      )}
      {tab === 'history' && (
        <>
          <Card title={tr('Maintenance log')} className="span-2">
            <EventLog events={data.events} onChanged={reload} show="part" />
          </Card>
          <Timeline bikeId={data.id} />
          <Card title={tr('Brake circuits')}>
            {data.brakes.length === 0 ? (
              <Empty title={tr('No brake circuits installed')} />
            ) : (
              <ul className="list">
                {data.brakes.map((b) => (
                  <li key={b.component_id}>
                    <strong>{b.position}</strong>
                    <Link to={`/inventory/${b.component_id}`}>{b.label}</Link>
                    {b.fluid && <StatusBadge status={b.fluid.status} />}
                    <span className="small muted">{b.last_bleed ? tr('Last bleed {date}: {x} → {x2}', { date: when(b.last_bleed.date), x: b.last_bleed.symptom ?? '', x2: b.last_bleed.outcome ?? '?' }) : tr('No bleed recorded')}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={tr('Installation history')}>
            <details className="task-group" data-group="install-history">
              <summary>
                <strong>{trn('{n} entry', '{n} entries', data.history.length)}</strong>
                <span className="muted small">{tr('which part was on the bike when')}</span>
              </summary>
              <table className="table">
                <thead>
                  <tr>
                    <th>{tr('Part')}</th>
                    <th>{tr('Slot')}</th>
                    <th>{tr('From')}</th>
                    <th>{tr('Until')}</th>
                    <th>{tr('Reason')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.history.map((h) => (
                    <tr key={h.id} className={h.voided ? 'excluded' : ''}>
                      <td>
                        <Link to={`/inventory/${h.component_id}`}>{h.label}</Link>
                      </td>
                      <td>
                        {slotName(h.slot)}
                        {h.on_label && <span className="small muted"> · {tr('on {label}', { label: h.on_label })}</span>}
                      </td>
                      <td>{when(h.installed_at)}</td>
                      <td>{h.removed_at ? when(h.removed_at) : tr('now')}</td>
                      <td>{h.voided ? tr('corrected (void)') : h.removal_reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </Card>
          <Journal bikeId={data.id} className="span-2" />
          <ChangeLog bikeId={data.id} refresh={data} className="span-2" />
        </>
      )}
      {tab === 'costs' && (
        <>
          <CostCard bike={data} onEdit={() => setSheet({ kind: 'costs' })} onFrame={() => setSheet({ kind: 'frameCost' })} />
          <Bundles bikeId={data.id} refresh={data} onChanged={(msg) => { toast(msg); reload() }} className="span-2" />
        </>
      )}
      {sheet?.kind === 'edit' && (
        <Sheet title={tr('Edit bike · {name}', { name: data.name })} onClose={() => setSheet(null)} footer="close">
          <div className="form edit-bike">
            <div className="edit-bike-photo">
              <BikePhoto bike={data} />
              <div className="bike-photo-actions">
                <button type="button" className="linklike" disabled={photo.busy} onClick={photo.pick}>
                  {photo.busy ? tr('Saving photo…') : data.photo_url ? tr('Change photo') : tr('Add photo')}
                </button>
                {data.photo_url && (
                  <button type="button" className="linklike" onClick={photo.remove}>
                    {tr('Remove photo')}
                  </button>
                )}
              </div>
            </div>
            <div className="field">
              <span className="field-label">{tr('Odometer')}</span>
              {data.usage.starting_km !== null ? (
                <p className="small">
                  {data.usage.starting_is_estimate ? '≈' : ''}
                  {km(data.usage.starting_km, 0)} {tr('as of')} {when(data.usage.starting_effective)}
                  {data.usage.starting_is_estimate ? tr(' (estimate)') : ''}{tr(', plus')} {km(data.usage.ride_km)} {tr('from rides since.')}
                </p>
              ) : (
                <p className="small muted">{tr('Not set')}</p>
              )}
              <OdometerEdit bike={data} onSaved={reload} />
            </div>
            <ShiftingSelect bike={data} onSaved={reload} />
            {retired && <p className="small"><Tag>{tr('retired')}</Tag> {tr('Hidden from the bike list; its rides, km and history are kept. Restore brings it back.')}</p>}
          </div>
        </Sheet>
      )}
      {sheet?.kind === 'installType' && (
        <Sheet title={tr('Install {x} · {name}', { x: sheet.type === 'TIRE' ? tr('a tire') : sheet.type === 'INNER_TUBE' ? tr('an inner tube') : tr('a part'), name: data.name })} onClose={() => setSheet(null)}>
          <InstallHere
            componentType={sheet.type}
            bikeId={data.id}
            prefer={sheet.prefer}
            onCancel={() => setSheet(null)}
            onChange={(cid) => nav(`/inventory/${cid}?do=replace`)}
            onDone={finished}
          />
        </Sheet>
      )}
      {sheet?.kind === 'install' && (
        <Sheet title={tr('Install a part')} onClose={() => setSheet(null)}>
          <InstallForm bikeId={data.id} onDone={done} />
        </Sheet>
      )}
      {sheet?.kind === 'frameCost' && data.cost_detail.frame && (
        <Sheet title={tr('Frame purchase · {name}', { name: data.name })} onClose={() => setSheet(null)}>
          <FramePurchaseForm frame={data.cost_detail.frame} bikePriced={data.purchase_price_cents !== null} onDone={() => finished(tr('Saved.'))} />
        </Sheet>
      )}
      {sheet?.kind === 'costs' && (
        <Sheet title={tr('Purchase price · {name}', { name: data.name })} onClose={() => setSheet(null)}>
          <PurchaseForm bike={data} onDone={() => finished(tr('Saved.'))} />
        </Sheet>
      )}
      {sheet?.kind === 'groupset' && (
        <Sheet title={`${sheet.replace ? tr('Replace whole groupset') : tr('Add a groupset')} · ${data.name}`} onClose={() => setSheet(null)}>
          <GroupsetImport bikeId={data.id} initialOccupied={sheet.replace ? 'REPLACE' : 'KEEP'} onDone={finished} />
        </Sheet>
      )}
      {sheet?.kind === 'wheelset' && (
        <Sheet title={tr('Group wheels into a wheelset · {name}', { name: data.name })} onClose={() => setSheet(null)}>
          <WheelsetForm bikeId={data.id} onDone={done} />
        </Sheet>
      )}
      {sheet?.kind === 'swap' && (
        <Sheet title={`${sheet.title} · ${data.name}`} onClose={() => setSheet(null)}>
          {sheet.tube ? <SwapTube bikeId={data.id} onDone={finished} /> : <SwapPart rows={sheet.rows} setup={data.setup} remove={sheet.remove} onDone={done} />}
        </Sheet>
      )}
      {sheet?.kind === 'rotate' && (
        <Sheet title={`${tr('Rotate tires')} · ${data.name}`} onClose={() => setSheet(null)}>
          <RotateTires bikeId={data.id} setup={data.setup} onDone={finished} />
        </Sheet>
      )}
      {sheet?.kind === 'retire' && (
        <Sheet title={tr('Retire or delete · {name}', { name: data.name })} onClose={() => setSheet(null)}>
          <RetireBike bike={data} onRetired={() => (setSheet(null), toast(tr('{name} retired. Bikes → Retired bikes shows it; Restore brings it back.', { name: data.name })), reload())} />
        </Sheet>
      )}
      {sheet?.kind === 'log' && (
        <Sheet
          title={sheet.componentId && sheet.actionCode ? `${meta.actions.find((a) => a.code === sheet.actionCode)?.name ?? ''} · ${data.setup.find((r) => r.component_id === sheet.componentId)?.label ?? ''}` : tr('Record maintenance · {name}', { name: data.name })}
          subtitle={sheet.componentId ? data.name : undefined}
          onClose={() => setSheet(null)}
        >
          <LogMaintenance bikeId={sheet.componentId ? undefined : data.id} componentId={sheet.componentId} actionCode={sheet.actionCode} tasks={data.queue} onDone={finished} />
        </Sheet>
      )}
    </div>
  )
}

// The bike's photo, name and key numbers. Full on Overview; on the other sections a compact line (small
// photo, name, km, what is due) so the content starts high on a phone.
function BikeHeader({ bike, compact, openIncidents, onRecord, onRestore, menu }: { bike: BikeDetail; compact: boolean; openIncidents: number; onRecord: () => void; onRestore: () => void; menu: ReactNode }) {
  const q = bike.queue
  const overdue = q.filter((t) => t.status === 'OVERDUE').length
  const due = q.filter((t) => t.status === 'DUE' || t.status === 'ATTENTION').length
  const sub = [[bike.maker, bike.model].filter(Boolean).join(' '), bike.year, bike.groupset && bike.groupset.name !== tr('Groupset') ? bike.groupset.name : null].filter(Boolean).join(' · ')
  const retired = bike.status === 'RETIRED'
  const pills = (
    <div className="garage-status">
      {retired && <span className="pill pill-neutral">{tr('retired')}</span>}
      {overdue > 0 && <span className="pill pill-bad">{tr('{n} overdue', { n: overdue })}</span>}
      {due > 0 && <span className="pill pill-bad">{tr('{n} due', { n: due })}</span>}
      {openIncidents > 0 && (
        <span className="pill pill-bad">
          <Icon name="alert" size={14} /> {trn('{n} open incident', '{n} open incidents', openIncidents)}
        </span>
      )}
      {!retired && overdue + due + openIncidents === 0 && <span className="pill pill-ok">{tr('Nothing due')}</span>}
    </div>
  )
  const actions = (
    <div className="bike-head-actions">
      {retired ? (
        <button className="btn btn-primary" onClick={onRestore}>
          {tr('Restore bike')}
        </button>
      ) : (
        // no floating button (it would cover rows and the bottom bar): in the header, an icon on a phone's compact header
        <button className={`btn btn-primary ${compact ? 'record-compact' : ''}`} aria-label={tr('Record maintenance')} title={tr('Cleaning, lubing, waxing, charging, checks, bleeds, repairs: anything you did to the bike or a part')} onClick={onRecord}>
          <Icon name="plus" /> <span className="hide-phone">{tr('Record maintenance')}</span>
          {!compact && <span className="phone-only">{tr('Record')}</span>}
        </button>
      )}
      {menu}
    </div>
  )
  if (compact)
    return (
      <section className="card span-2 bike-head bike-head-compact">
        <BikePhoto bike={bike} className="bike-thumb" />
        <div className="bike-head-text">
          <h1 className="bike-name">{bike.name}</h1>
          <div className="bike-head-line">
            <span className="garage-km">{usageText(bike.usage)}</span>
            {pills}
          </div>
        </div>
        {actions}
      </section>
    )
  return (
    <section className="card span-2 bike-head">
      <BikePhoto bike={bike} className="bike-head-photo" />
      <div className="bike-head-text">
        <h1 className="bike-name">{bike.name}</h1>
        {sub && <p className="muted bike-sub">{sub}</p>}
        <div className="stats bike-stats">
          <div>
            <span className="stat">{usageText(bike.usage)}</span>
            <span className="muted small">{certaintyLabel(bike.usage)}</span>
          </div>
          <div>
            <span className="stat">{bike.usage.ride_count}</span>
            <span className="muted small">
              {bike.usage.ride_count === 1 ? tr('ride') : tr('rides')}
              {(bike.usage.rides_before_start ?? 0) > 0 && tr(' (+{rides_before_start} before tracking, inside the starting km)', { rides_before_start: bike.usage.rides_before_start })}
            </span>
          </div>
          <div>
            <span className="stat">{bike.usage.hours.toFixed(0)} h</span>
            <span className="muted small">{tr('ride time')}</span>
          </div>
        </div>
        {pills}
      </div>
      {actions}
    </section>
  )
}

const NOW = ['OVERDUE', 'DUE', 'ATTENTION']
const BIKE_TASKS = 4

// What this bike needs now, safety items first; the rest of its reminders (soon, snoozed, OK) one tap away.
function BikeAttention({ bike, reload }: { bike: BikeDetail; reload: () => void }) {
  const [all, setAll] = useState(false)
  const now = prioritise(bike.queue.filter((t) => NOW.includes(t.status)))
  const shown = all ? now : now.slice(0, BIKE_TASKS)
  return (
    <Card
      title={<>{tr('Needs attention')} {now.length > 0 && <span className="count count-bad">{now.length}</span>}</>}
      className="span-2 needs-attention"
    >
      {now.length === 0 ? (
        <p className="all-clear">
          <Icon name="check" /> {tr('Nothing due on this bike right now.')}
        </p>
      ) : (
        <TaskList tasks={shown} onChange={reload} oneBike />
      )}
      {now.length > BIKE_TASKS && !all && (
        <button type="button" className="linklike more-link" onClick={() => setAll(true)}>
          {tr('Show all {n}', { n: now.length })} <Icon name="chevronDown" size={16} />
        </button>
      )}
      <details className="task-group" data-group="all-reminders">
        <summary>
          <strong>{tr('All reminders of this bike')}</strong>
          <span className="muted small">{trn('{n} reminder', '{n} reminders', bike.queue.length)}</span>
        </summary>
        {bike.queue.length === 0 ? <Empty title={tr('No rules apply to the installed parts yet.')} /> : <GroupedTasks tasks={bike.queue} onChange={reload} nothingDue={null} oneBike />}
      </details>
    </Card>
  )
}

// The chain on the bike at a glance with its routine jobs one tap away. Rotation (several chains) is managed
// on Components → Chain rotation; the chain's own page has its full history.
function ChainSummary({ bikeId, refresh, onRecord, onRotation }: { bikeId: number; refresh: unknown; onRecord: (componentId: number, actionCode: string) => void; onRotation: () => void }) {
  const { meta } = useApp()
  const { data, reload } = useApi<ChainRotationData>(`/bikes/${bikeId}/chains`)
  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh])
  const c = data?.chains.find((x) => x.component_id === data.on)
  if (!data || !c) return null
  const ws = c.wax_status
  const u = ws ? urgency(ws) : null
  const quick = ['WAX_HOT', 'WAX_LIQUID', 'CHAIN_MEASURE_WEAR'].map((code) => meta.actions.find((a) => a.code === code)).filter((a): a is NonNullable<typeof a> => !!a)
  const ready = data.chains.filter((x) => x.state === 'READY_TO_INSTALL' && x.component_id !== data.on).length
  return (
    <Card
      title={
        <>
          {tr('Chain')} <span className="muted small">{c.label}</span>
        </>
      }
      className="chain-card"
      actions={<Link to={`/inventory/${c.component_id}`}>{tr('Open chain')}</Link>}
    >
      <div className="chain-stats">
        <div>
          <span className="stat">{c.km_since_hot_wax !== null ? km(c.km_since_hot_wax, 0) : '—'}</span>
          <span className="muted small">{c.km_since_hot_wax !== null ? tr('since hot wax') : tr('no hot wax yet')}</span>
        </div>
        <div>
          <span className="stat">{c.last_wear?.value != null ? `${c.last_wear.value.toLocaleString(locale)} ${c.last_wear.unit ?? ''}` : '—'}</span>
          <span className="muted small">{c.last_wear ? tr('wear on {date}', { date: when(c.last_wear.date) }) : tr('wear not measured')}</span>
        </div>
        <div>
          <span className="stat">{km(c.lifetime_km, 0)}</span>
          <span className="muted small">{trn('lifetime · {n} wax cycle', 'lifetime · {n} wax cycles', c.wax_cycles)}</span>
        </div>
      </div>
      {u && ws && ws.status !== 'OK' && <p className={`chain-urgency urg-${u.tone}`}>{ws.name}: {u.text}</p>}
      <div className="chips">
        {quick.map((a) => (
          <button key={a.code} type="button" className="btn" onClick={() => onRecord(c.component_id, a.code)}>
            {a.code === 'WAX_HOT' && <Icon name="droplet" size={16} />} {a.name}
          </button>
        ))}
      </div>
      {data.chains.length > 1 && (
        <button type="button" className="linklike more-link" onClick={onRotation}>
          {trn('Chain rotation: {n} chain', 'Chain rotation: {n} chains', data.chains.length)}
          {ready > 0 ? ` · ${trn('{n} waxed and ready', '{n} waxed and ready', ready)}` : ''} <Icon name="chevronRight" size={16} />
        </button>
      )}
    </Card>
  )
}

// One tile per part group with what its parts need; a tap opens Components.
function GroupTiles({ bike, onOpen, onAttention }: { bike: BikeDetail; onOpen: () => void; onAttention: () => void }) {
  const { meta } = useApp()
  const placed = placeRows(bike.setup, meta.component_types)
  const status = partStatus(bike.queue)
  const groups = PART_GROUPS.filter(([g]) => placed[g].length > 0)
  if (!groups.length) return null
  const anyWork = bike.setup.some((r) => NEEDS_WORK.includes(status.get(r.component_id) ?? 'OK'))
  return (
    <Card title={tr('Components')} className="group-tiles-card" actions={<button className="linklike small" onClick={onOpen}>{trn('All {n} part', 'All {n} parts', bike.setup.length)}</button>}>
      <div className="group-tiles">
        {groups.map(([g, label]) => {
          const c = groupCounts(placed[g], status)
          const pills = groupPills(c)
          return (
            <button key={g} type="button" className="group-tile" onClick={c.overdue || c.due || c.soon ? onAttention : onOpen}>
              <strong>{label}</strong>
              <span className="muted small">{trn('{n} part', '{n} parts', c.parts)}</span>
              <span className="garage-status">
                {pills.length ? pills.map((p) => <span key={p.text} className={`pill pill-${p.tone}`}>{p.text}</span>) : <span className="muted small">{tr('no reminders')}</span>}
              </span>
            </button>
          )
        })}
      </div>
      {anyWork && (
        <button type="button" className="linklike more-link" onClick={onAttention}>
          {tr('Parts that need work')} <Icon name="chevronRight" size={16} />
        </button>
      )}
    </Card>
  )
}

// The last few things done to the bike; the full log is under Service history.
function RecentWork({ events, onAll }: { events: EventRow[]; onAll: () => void }) {
  const rows = events.filter((e) => !e.voided).slice(0, 4)
  return (
    <Card title={tr('Recently done')} className="recent-work" actions={events.length > 0 && <button className="linklike small" onClick={onAll}>{tr('Service history')}</button>}>
      {rows.length === 0 ? (
        <p className="small muted">{tr('No work recorded yet.')}</p>
      ) : (
        <ul className="list recent-list">
          {rows.map((e) => (
            <li key={e.id}>
              <span className="muted small recent-date">{dayShort(e.performed_at, e.date_only)}</span>
              <span>
                {e.action}
                {e.component && <span className="muted"> · {e.component}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

const isWheel = (r: SetupRow) => r.component_type === 'FRONT_WHEEL' || r.component_type === 'REAR_WHEEL'

function RetireBike({ bike, onRetired }: { bike: BikeDetail; onRetired: () => void }) {
  const nav = useNavigate()
  const { toast } = useApp()
  const c = bike.history_counts
  const empty = Object.values(c).every((n) => n === 0)
  const [partsOff, setPartsOff] = useState(bike.setup.length > 0)
  const [at, setAt] = useState(today())
  const [err, setErr] = useState<string | null>(null)
  const [opId] = useState(newOpId)
  async function retire() {
    setErr(null)
    try {
      await api.post(`/bikes/${bike.id}/retire`, partsOff ? { parts_off_at: at } : {}, opId)
      onRetired()
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  async function del() {
    if (!(await confirmAction({ title: tr('Delete {name} for good?', { name: bike.name }), message: tr('This cannot be undone.'), confirmLabel: tr('Delete bike'), danger: true }))) return
    try {
      await api.del(`/bikes/${bike.id}`)
      toast(`${bike.name} deleted.`)
      nav('/bikes')
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  return (
    <div className="form">
      {empty ? (
        <>
          <p>{tr('Nothing is recorded on {name} yet (no rides, parts, maintenance or notes), so it can be deleted for good.', { name: bike.name })}{bike.strava_gear_id ? tr(' Strava sync will not create it again; its rides come in without a bike.') : ''}</p>
          <div className="form-actions">
            <button className="btn btn-danger" onClick={del}>
              {tr('Delete bike')}
            </button>
          </div>
          <p className="small muted">{tr('Or retire it below if you want to keep it.')}</p>
        </>
      ) : (
        <p className="small muted">
          {tr('{name} has {rides} and {installations} on record. Retire it to hide it with its rides, km and history kept (you can restore it any time), or delete it for good below.', { name: bike.name, rides: trn('{n} ride', '{n} rides', c.rides), installations: trn('{n} part installation', '{n} part installations', c.installations) })}
        </p>
      )}
      {bike.setup.length > 0 && (
        <label className="check">
          <input type="checkbox" checked={partsOff} onChange={(e) => setPartsOff(e.target.checked)} /> {tr('Take its parts off and store them (they keep their km; the frame stays with the bike)')}
        </label>
      )}
      {partsOff && bike.setup.length > 0 && (
        <Field label={tr('Parts off on')}>
          <input type="date" value={at} onChange={(e) => setAt(e.target.value)} />
        </Field>
      )}
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" onClick={retire}>
          {tr('Retire bike')}
        </button>
      </div>
      {!empty && <PurgeBike bike={bike} />}
    </div>
  )
}

interface PurgePreview {
  name: string
  rides: number
  rides_km: number
  imported_rides: number
  parts: { id: number; label: string; km_on_bike: number }[]
  maintenance: number
  notes: number
}

// Delete a bike WITH its history (Dirk 2026-11-02, DECISIONS 128): what goes is listed, the name must be typed,
// a backup is kept first (Settings → Backups → Restore undoes it). The bike and its rides are shown nowhere
// any more (the history stays in the file, append-only). Parts are never deleted.
function PurgeBike({ bike }: { bike: BikeDetail }) {
  const nav = useNavigate()
  const { toast } = useApp()
  const [open, setOpen] = useState(false)
  const pv = useApi<PurgePreview>(open ? `/bikes/${bike.id}/purge-preview` : null)
  const [name, setName] = useState('')
  const [retireParts, setRetireParts] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  async function go() {
    setErr(null)
    setBusy(true)
    try {
      const r = await api.post<{ name: string; backup: string | null }>(`/bikes/${bike.id}/purge`, { confirm_name: name, retire_parts: retireParts })
      toast(tr('{name} deleted for good.{x}', { name: r.name, x: r.backup ? tr(' A backup was kept first (Settings → Backup and restore).') : '' }))
      nav('/bikes')
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }
  const d = pv.data
  return (
    <details className="purge-bike" onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="small">{tr('Delete {name} for good…', { name: bike.name })}</summary>
      {pv.loading && !d && <Loading />}
      {d && (
        <div className="form">
          <p className="small">{d.name} {tr('disappears from Bike Log for good: from the bike list, the overview, every picker and report.')}</p>
          <ul className="small">
            <li>
              {trn('Its {n} ride ({km}) no longer counts and is not listed; rides from Strava or a CSV file are not imported again.', 'Its {n} rides ({km}) no longer count and are not listed; rides from Strava or a CSV file are not imported again.', d.rides, { km: km(d.rides_km, 0) })}
            </li>
            <li>
              {tr('Its {maintenance} and {notes} go with it (entries on a part stay with the part).', { maintenance: trn('{n} maintenance entry', '{n} maintenance entries', d.maintenance), notes: trn('{n} note / incident', '{n} notes / incidents', d.notes) })}
            </li>
            <li>
              {trn('Its {n} part is not deleted: it comes off into storage and keeps the km it rode on {name}.', 'Its {n} parts are not deleted: they come off into storage and keep the km they rode on {name}.', d.parts.length, { name: d.name })}
            </li>
          </ul>
          {d.parts.length > 0 && (
            <label className="check">
              <input type="checkbox" checked={retireParts} onChange={(e) => setRetireParts(e.target.checked)} /> {tr('Also retire its parts (they leave the Inventory lists; Part life still shows them)')}
            </label>
          )}
          <Field label={tr('Type "{name}" to confirm', { name: d.name })} hint={tr('A backup is made first. Settings → Backup and restore → Restore brings everything back.')}>
            <input aria-label={tr('Bike name to confirm')} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <FormError error={err} />
          <div className="form-actions">
            <button className="btn btn-danger" disabled={busy || name.trim().toLowerCase() !== d.name.trim().toLowerCase()} onClick={go}>
              {tr('Delete for good')}
            </button>
          </div>
        </div>
      )}
    </details>
  )
}

// Everyday part changes in one place. A swap opens the normal Replace dialog for the part of that type
// on this bike (after a pick when there are several), so spares, stock and carried-over parts work as usual.
// wheels on this bike without a tire on them
const bareOf = (setup: SetupRow[], type = 'TIRE') => setup.filter((w) => isWheel(w) && !setup.some((r) => r.component_type === type && r.parent_component_id === w.component_id))
// wheels without a recorded inner tube (Dirk rides tubes; tubeless wheels need none)
const tubelessOf = (setup: SetupRow[]) => bareOf(setup, 'INNER_TUBE').filter((w) => w.tire_setup !== 'TUBELESS' && w.tire_setup !== 'TUBULAR')

// One "Change parts" menu for the bike (Phase 3): swaps, installs, removals and groupset work, which used to be
// a card of buttons. Every action and form is the same as before; an item that cannot apply is shown
// disabled with the reason.
function ChangePartsMenu({ setup, hasGroupset, onSwap, onRotate, onRemove, onInstall, onWheelset, onReplaceGroupset, onAddGroupset, onInstallTire, onInstallTube }: { setup: SetupRow[]; hasGroupset: boolean; onSwap: (title: string, rows: SetupRow[], tube?: boolean) => void; onRotate: () => void; onRemove: (rows: SetupRow[]) => void; onInstall: () => void; onWheelset: () => void; onReplaceGroupset: () => void; onAddGroupset: () => void; onInstallTire: () => void; onInstallTube: () => void }) {
  const { meta } = useApp()
  // drivetrain, brakes, controls and the Di2 / AXS battery
  const groupsetParts = setup.filter((r) => r.component_type === 'BATTERY' || CATEGORY_GROUP[meta.component_types.find((t) => t.code === r.component_type)?.category ?? ''] === 'GROUPSET')
  const of = (t: string) => setup.filter((r) => r.component_type === t)
  const wheelsets = of('WHEELSET')
  const looseWheels = setup.filter((r) => r.depth === 0 && isWheel(r))
  const bareWheels = bareOf(setup)
  const noTube = tubelessOf(setup)
  const tiredWheels = setup.filter((r) => isWheel(r) && setup.some((t) => t.component_type === 'TIRE' && t.parent_component_id === r.component_id))
  const canRotate = setup.some((r) => r.component_type === 'FRONT_WHEEL') && setup.some((r) => r.component_type === 'REAR_WHEEL') && tiredWheels.length > 0
  const item = (label: string, onClick: () => void, off?: string | false, title?: string) => (
    <button type="button" role="menuitem" disabled={!!off} title={off || title || undefined} onClick={onClick}>
      {label}
      {off && <span className="menu-why">{off}</span>}
    </button>
  )
  return (
    <MoreMenu label={tr('Change parts')} text={tr('Change parts')} className="change-parts">
      <span className="menu-head">{tr('Add parts')}</span>
      {item(tr('Install a part'), onInstall)}
      {bareWheels.length > 0 && item(tr('Install a tire'), onInstallTire, false, tr('No tire on {join}', { join: bareWheels.map((w) => w.label).join(tr(' and ')) }))}
      {noTube.length > 0 && item(tr('Install an inner tube'), onInstallTube, false, tr('No inner tube recorded on {join}. Once it is in, its km count.', { join: noTube.map((w) => w.label).join(tr(' and ')) }))}
      {!hasGroupset && item(tr('Add groupset'), onAddGroupset, false, tr('Set up the bike: all parts of a groupset template in one go'))}
      <span className="menu-head">{tr('Swap')}</span>
      {item(tr('Swap chain'), () => onSwap(tr('Swap chain'), of('CHAIN')), of('CHAIN').length === 0 && tr('No chain installed'))}
      {wheelsets.length > 0
        ? item(tr('Swap wheelset'), () => onSwap(tr('Swap wheelset'), wheelsets))
        : item(tr('Swap wheels'), () => onSwap(tr('Swap a wheel'), setup.filter(isWheel)), setup.filter(isWheel).length === 0 && tr('No wheels installed'))}
      {item(tr('Swap tire'), () => onSwap(tr('Swap a tire'), of('TIRE')), of('TIRE').length === 0 && tr('No tires installed'))}
      {item(tr('Swap tube'), () => onSwap(tr('Swap tube'), [], true))}
      {item(tr('Rotate tires'), onRotate, !canRotate && tr('Needs a front and a rear wheel with a tire'), tr('Move a tire to the other wheel, take the tire there off and put a new one on, in one step'))}
      {item(tr('Swap another part'), () => onSwap(tr('Swap a part'), setup), setup.length === 0 && tr('Nothing installed yet'))}
      <span className="menu-head">{tr('Groupset')}</span>
      {item(tr('Change a groupset part'), () => onSwap(tr('Change a groupset part'), groupsetParts), groupsetParts.length === 0 && tr('No groupset parts on this bike'), tr('Change one part, e.g. an Ultegra crankset for a Dura-Ace one'))}
      {item(tr('Replace whole groupset'), onReplaceGroupset, groupsetParts.length === 0 && tr('No groupset parts on this bike'), tr('Put a different groupset on: the old parts come off and keep their km'))}
      {looseWheels.length > 0 && item(tr('Group wheels into a wheelset'), onWheelset)}
      <span className="menu-sep" />
      {item(tr('Remove a part'), () => onRemove(setup), setup.length === 0 && tr('Nothing installed yet'), tr('Take a part off without putting another one on'))}
    </MoreMenu>
  )
}

function SwapPart({ rows, setup, remove, onDone }: { rows: SetupRow[]; setup: SetupRow[]; remove?: boolean; onDone: (c: Change) => void }) {
  const { meta } = useApp()
  const [picked, setPicked] = useState<number | null>(rows.length === 1 ? rows[0].component_id : null)
  const where = (r: SetupRow) => {
    const parent = setup.find((p) => p.component_id === r.parent_component_id)
    return parent ? tr('on {label}', { label: parent.label }) : slotName(r.slot)
  }
  return (
    <div className="form">
      {rows.length > 1 && (
        <fieldset className="field">
          <legend className="field-label">{tr('Which one?')}</legend>
          <div className="pick-list">
            {rows.map((r) => (
              <label key={r.component_id} className={`pick ${picked === r.component_id ? 'pick-on' : ''}`}>
                <input type="radio" name="swap-pick" checked={picked === r.component_id} onChange={() => setPicked(r.component_id)} />
                <span>
                  <strong>{r.label}</strong> <span className="small muted">· {r.type_name} · {where(r)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {picked !== null &&
        (remove ? (
          <RemoveForm key={picked} componentId={picked} suggested={meta.component_types.find((t) => t.code === rows.find((r) => r.component_id === picked)?.component_type)?.removed_default ?? 'STORED'} onDone={(c) => onDone(c)} />
        ) : (
          <ReplaceForm key={picked} componentId={picked} onDone={(c) => onDone(c)} />
        ))}
    </div>
  )
}

// The bike's rides, newest first; a click opens the ride (same view as Rides → ride).
function BikeRides({ bikeId, onChanged }: { bikeId: number; onChanged: () => void }) {
  const { toast } = useApp()
  const { data, error, loading, reload } = useApi<RideRow[]>(`/rides?limit=1000&view=active&bike_id=${bikeId}`)
  const [open, setOpen] = useState<number | null>(null)
  if (loading && !data) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  const rides = data ?? []
  const totalKm = rides.reduce((a, r) => a + (r.distance_km ?? 0), 0)
  const totalS = rides.reduce((a, r) => a + (r.duration_s ?? 0), 0)
  return (
    <Card title={tr('Rides')} className="span-2">
      {rides.length === 0 ? (
        <Empty title={tr('No rides on this bike yet')}>{tr('Add a ride, import a CSV or sync Strava under Rides.')}</Empty>
      ) : (
        <>
          <p className="small muted">
            {trn('{n} ride', '{n} rides', rides.length)} · {km(totalKm, 0)} · {duration(totalS)} {tr('recorded ride time')}
            {rides.length >= 1000 ? tr(' (latest 1000 shown)') : ''}
          </p>
          <table className="table rides bike-rides">
            <thead>
              <tr>
                <th>{tr('Date')}</th>
                <th>{tr('Name')}</th>
                <th className="num">{tr('Distance')}</th>
                <th className="num">{tr('Time')}</th>
                <th>{tr('Notes')}</th>
              </tr>
            </thead>
            <tbody>
              {rides.map((r) => (
                <tr key={r.id} onClick={() => setOpen(r.id)}>
                  <td>{when(r.start_time_utc ?? r.ride_date)}</td>
                  <td>
                    <button className="linklike">{r.name || tr('Ride')}</button>
                  </td>
                  <td className="num">{km(r.distance_km)}</td>
                  <td className="num">{duration(r.duration_s)}</td>
                  <td>
                    {r.outdoor ? <Tag tone="good">{tr('outdoor')}</Tag> : <Tag tone="info">{tr('indoor')}</Tag>}
                    {r.conditions === 'WET' && <Tag tone="info">{tr('wet')}</Tag>}
                    {r.incidents > 0 && <Tag tone="bad">{trn('{n} incident', '{n} incidents', r.incidents)}</Tag>}
                    {r.flags.length > 0 && <Tag tone="warn">{codeText(r.flags[0].code)}</Tag>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {open !== null && (
        <Sheet title={tr('Ride')} onClose={() => setOpen(null)} footer="close">
          <RideDetailView
            id={open}
            onChanged={(c) => {
              if (c?.notice) toast(c.notice)
              reload()
              onChanged()
            }}
          />
        </Sheet>
      )}
    </Card>
  )
}

// Service status: what needs doing first; reminders that need a first entry and those that are fine fold away.

const CATEGORY_GROUP: Record<string, string> = {
  Drivetrain: 'GROUPSET',
  Brakes: 'GROUPSET',
  Controls: 'GROUPSET',
  Wheels: 'WHEELS',
  Cockpit: 'COCKPIT',
  'Contact points': 'CONTACT',
  Frame: 'FRAME',
  Electronics: 'ELECTRONICS',
}

const COST_KIND: Record<string, string> = { PART: 'part', BUNDLE: 'bundle', STOCK: tr('from stock'), SERVICE: 'service' }

// Electronic or mechanical shifting: decides whether Di2 checks or cable checks apply to this bike.
/** Change the bike's odometer when tracking started, or mark it as known (DECISIONS 151). The old value is
 *  kept as history (voided, never deleted); an automatic frame part that carried the old value follows. */
function OdometerEdit({ bike, onSaved }: { bike: BikeDetail; onSaved: () => void }) {
  const { toast } = useApp()
  const u = bike.usage
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ km: '', date: '', estimate: false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  function start() {
    setF({ km: u.starting_km !== null ? String(u.starting_km) : '', date: (u.starting_effective ?? today()).slice(0, 10), estimate: u.starting_is_estimate && u.starting_km !== 0 })
    setError(null)
    setOpen(true)
  }
  async function send(body: { km: number; effective: string | null; is_estimate: boolean }, msg: string) {
    setBusy(true)
    setError(null)
    try {
      await api.post(`/bikes/${bike.id}/starting-usage`, body)
      toast(msg)
      setOpen(false)
      onSaved()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const kmValue = Number(f.km.replace(',', '.'))
  return (
    <div className="small">
      {!open && (
        <>
          {u.starting_km !== null && u.starting_is_estimate && (
            <button className="btn btn-small" disabled={busy} title={tr('The odometer value is exact, not a guess')}
              onClick={() => send({ km: u.starting_km as number, effective: u.starting_effective, is_estimate: false }, tr('Odometer marked as known.'))}>
              {tr('Mark as known')}
            </button>
          )}{' '}
          <button className="btn btn-small" onClick={start}>
            {u.starting_km !== null ? tr('Change odometer') : tr('Set odometer')}
          </button>
        </>
      )}
      {open && (
        <div className="form">
          <Field label={tr('Odometer when you start tracking')} hint={tr('A new bike: 0 km. Rides before this date are inside this value.')}>
            <div className="row">
              <input inputMode="decimal" aria-label={tr('Odometer km')} value={f.km} onChange={(e) => setF({ ...f, km: e.target.value })} placeholder="km" />
              <input type="date" aria-label={tr('Odometer date')} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            </div>
          </Field>
          <label className="check">
            <input type="checkbox" checked={f.estimate && kmValue !== 0} disabled={kmValue === 0} onChange={(e) => setF({ ...f, estimate: e.target.checked })} /> {tr('The odometer value is an estimate')}
          </label>
          <FormError error={error} />
          <div className="form-actions">
            <button className="btn" onClick={() => setOpen(false)}>{tr('Cancel')}</button>
            <button className="btn btn-primary" disabled={busy || f.km.trim() === '' || Number.isNaN(kmValue)}
              onClick={() => send({ km: kmValue, effective: f.date || null, is_estimate: f.estimate && kmValue !== 0 }, tr('Odometer saved.'))}>
              {busy ? tr('Saving…') : tr('Save')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function ShiftingSelect({ bike, onSaved }: { bike: BikeDetail; onSaved: () => void }) {
  const { meta, toast } = useApp()
  const label = (code: string | null) => lc(meta.shifting_types.find((t) => t.code === code)?.label)
  async function save(v: string) {
    try {
      await api.patch(`/bikes/${bike.id}`, { shifting: v || null })
      toast(v ? tr('Shifting set to {label}.', { label: label(v) }) : tr('Shifting not set.'))
      onSaved()
    } catch (e) {
      toast((e as Error).message)
    }
  }
  return (
    <label className="inline-field small">
      {tr('Shifting')}{' '}
      <select aria-label={tr('Shifting')} value={bike.shifting ?? ''} onChange={(e) => save(e.target.value)}>
        <option value="">{bike.shifting_effective ? tr('Not set ({label}: battery fitted)', { label: label(bike.shifting_effective) }) : tr('Not set')}</option>
        {meta.shifting_types.map((t) => (
          <option key={t.code} value={t.code}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function CostCard({ bike, onEdit, onFrame }: { bike: BikeDetail; onEdit: () => void; onFrame: () => void }) {
  const c = bike.cost_detail
  const fr = c.frame
  const perKm = bike.usage.total_km > 0 && c.total_cents ? Math.round(c.total_cents / bike.usage.total_km) : null
  const [open, setOpen] = useState(false)
  return (
    <Card
      title={tr('Costs')}
      className="span-2"
      actions={
        <>
          <button className="btn btn-small" onClick={onEdit}>
            {tr('Bike purchase price')}
          </button>
          {fr && (
            <button className="btn btn-small" onClick={onFrame}>
              {tr('Frame price')}
            </button>
          )}
        </>
      }
    >
      <div className="stats">
        <div>
          <span className="stat">{c.initial_known ? euro(c.initial_cents) : '—'}</span>
          <span className="muted small">
            {tr('initial cost')}{c.initial_source === 'FRAME' ? tr(' (the frame)') : ''}
            {c.purchase_date ? ` · ${when(c.purchase_date)}` : c.initial_known ? '' : tr(' · not entered')}
            {c.initial_source === 'FRAME' ? (fr?.shop ? ` · ${fr.shop}` : '') : bike.shop ? ` · ${bike.shop}` : ''}
          </span>
        </div>
        <div>
          <span className="stat">
            {c.estimated ? '≈' : ''}
            {euro(c.running_cents) || euro(0)}
          </span>
          <span className="muted small">
            {tr('running cost:')} {c.bundles_cents > 0 ? tr('bundles {bundles_cents} · ', { bundles_cents: euro(c.bundles_cents) }) : ''}{tr('parts')} {euro(c.parts_cents) || euro(0)} {tr('· from stock')} {euro(c.stock_cents) || euro(0)} {tr('· services')} {euro(c.services_cents) || euro(0)}
          </span>
        </div>
        <div>
          <span className="stat">{euro(c.total_cents) || euro(0)}</span>
          <span className="muted small">{tr('total')}{perKm !== null ? tr(' · {x}{perKm} per km', { x: bike.usage.certainty === 'INCOMPLETE' ? tr('at most ') : '', perKm: euro(perKm) }) : ''}</span>
        </div>
      </div>
      {fr && (
        <p className="small frame-cost">
          {tr('Frame:')} <Link to={`/inventory/${fr.component_id}`}>{fr.label}</Link>
          {fr.price_cents !== null ? ` · ${euro(fr.price_cents)}` : ''}
          {fr.purchase_date ? tr(' · bought {purchase_date}', { purchase_date: when(fr.purchase_date) }) : ''}
          {fr.shop ? ` · ${fr.shop}` : ''}
          <span className="muted">
            {' '}
            ·{' '}
            {
              {
                INITIAL: tr('counts as the initial cost (no bike purchase price entered)'),
                INCLUDED: tr('included in the bike purchase price, not counted again'),
                PART: tr('a later frame: counts as running cost'),
                NO_PRICE: c.initial_known ? tr('came with the bike') : tr('no price yet: enter it with Frame price (or the bike purchase price if you bought it complete)'),
                OTHER_BIKE: tr('counted on the bike it came from'),
              }[fr.counted]
            }
          </span>
        </p>
      )}
      {(c.unpriced_parts > 0 || c.estimated || c.unpriced_bundles > 0) && (
        <p className="small muted">
          {c.unpriced_bundles > 0 && trn('{n} bundle has no price yet. ', '{n} bundles have no price yet. ', c.unpriced_bundles)}
          {c.unpriced_parts > 0 &&
            trn('{n} installed part has no price{x2}; fine for parts that came with the bike. ', '{n} installed parts have no price{x2}; fine for parts that came with the bike. ', c.unpriced_parts, { x2: c.unpriced_labels?.length ? ` (${c.unpriced_labels.slice(0, 5).join(', ')}${c.unpriced_labels.length > 5 ? ', …' : ''})` : '' })}
          {c.estimated && tr('≈: parts taken from stock are valued at the average price paid for that stock.')}
        </p>
      )}
      {(c.items?.length ?? 0) > 0 && (
        <>
          <button className="btn btn-small" onClick={() => setOpen(!open)}>
            {open ? tr('Hide') : tr('Show')} {c.items?.length} {tr('cost entries')}
          </button>
          {open && (
            <ul className="list">
              {c.items?.map((i, n) => (
                <li key={n}>
                  <span className="muted small">{when(i.date)}</span>
                  <span>{i.groupset ? <Link to={`/bikes/${bike.id}/groupset`}>{i.text}</Link> : i.component_id ? <Link to={`/inventory/${i.component_id}`}>{i.text}</Link> : i.text}</span>
                  <Tag>{COST_KIND[i.kind]}</Tag>
                  <span>
                    {i.estimated ? '≈' : ''}
                    {euro(i.cents)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  )
}

function FramePurchaseForm({ frame, bikePriced, onDone }: { frame: NonNullable<BikeCosts['frame']>; bikePriced: boolean; onDone: () => void }) {
  const [f, setF] = useState({ price: centsInput(frame.price_cents), date: frame.purchase_date ?? '', shop: frame.shop ?? '' })
  const [err, setErr] = useState<string | null>(null)
  async function save() {
    setErr(null)
    const price = toCents(f.price)
    if (Number.isNaN(price)) return setErr(tr('Price: enter an amount such as 1999,00'))
    try {
      await api.patch(`/components/${frame.component_id}`, { price_cents: price, purchase_date: f.date || null, shop: f.shop.trim() || null })
      onDone()
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  return (
    <div className="form frame-purchase">
      <p className="small">
        <Link to={`/inventory/${frame.component_id}`}>{frame.label}</Link>
      </p>
      <div className="row">
        <Field label={tr('Frame price')} hint={tr('What you paid for the frame (and fork).')}>
          <input aria-label={tr('Frame price')} inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder="€" autoFocus />
        </Field>
        <Field label={tr('Bought on')}>
          <input aria-label={tr('Frame bought on')} type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </Field>
      </div>
      <div className="row">
        <ShopPicker value={f.shop} onChange={(v) => setF({ ...f, shop: v })} label={tr('Bought from')} />
      </div>
      <p className="small muted">
        {bikePriced
          ? tr('This bike has a bike purchase price, so the frame is shown as included in it and not counted twice.')
          : tr('Built up from a frame: the frame price is the initial cost. If you bought the bike complete, enter the bike purchase price instead.')}{' '}
        {tr('Serial number, size and the rest are on the frame\'s page (Edit details, Properties).')}
      </p>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" onClick={save}>
          {tr('Save')}
        </button>
      </div>
    </div>
  )
}

function PurchaseForm({ bike, onDone }: { bike: Bike; onDone: () => void }) {
  const [f, setF] = useState({ price: centsInput(bike.purchase_price_cents), date: bike.purchase_date ?? '', shop: bike.shop ?? '' })
  const [err, setErr] = useState<string | null>(null)
  async function save() {
    setErr(null)
    const price = toCents(f.price)
    if (Number.isNaN(price)) return setErr(tr('Price: enter an amount such as 3499,00'))
    try {
      await api.patch(`/bikes/${bike.id}`, { purchase_price_cents: price, purchase_date: f.date || null, shop: f.shop.trim() || null })
      onDone()
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  return (
    <div className="form">
      <div className="row">
        <Field label={tr('Purchase price')} hint={tr('What you paid for the bike, including the parts it came with.')}>
          <input inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder="€" autoFocus />
        </Field>
        <Field label={tr('Bought on')}>
          <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </Field>
      </div>
      <div className="row">
        <ShopPicker value={f.shop} onChange={(v) => setF({ ...f, shop: v })} label={tr('Bought from')} />
      </div>
      <p className="small muted">{tr('Running cost is added up from part prices, stock used on this bike and service costs; it is never typed in.')}</p>
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn btn-primary" onClick={save}>
          {tr('Save')}
        </button>
      </div>
    </div>
  )
}

function WheelsetForm({ bikeId, onDone }: { bikeId: number; onDone: (c: Change) => void }) {
  const [f, setF] = useState({ label: '', at: today() })
  const [preview, setPreview] = useState<Change | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [opId] = useState(newOpId)
  async function run(dry: boolean) {
    setErr(null)
    try {
      const r = await api.post<OpResult<unknown>>(`/bikes/${bikeId}/group-wheels${dry ? '?dry_run=true' : ''}`, { at: f.at, label: f.label || null }, dry ? undefined : opId)
      if (dry) setPreview(r.change)
      else onDone(r.change)
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  return (
    <div className="form">
      <p className="small muted">
        {tr('The front and rear wheel go into one wheelset with everything on them (tires, tubes, rotors, cassette, sensors). Each part keeps its own km. From then on you can move the whole wheelset to another bike in one step. The wheelset itself counts km from this date; add its km from before on its page if you know them.')}
      </p>
      <div className="row">
        <Field label={tr('Wheelset name')}>
          <input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder={tr('e.g. Reynolds AR58')} />
        </Field>
        <Field label={tr('From')}>
          <input type="date" value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} />
        </Field>
      </div>
      <ChangeNotice change={preview} />
      <FormError error={err} />
      <div className="form-actions">
        <button className="btn" onClick={() => run(true)}>
          {tr('Preview')}
        </button>
        <button className="btn btn-primary" onClick={() => run(false)}>
          {tr('Group wheels')}
        </button>
      </div>
    </div>
  )
}
